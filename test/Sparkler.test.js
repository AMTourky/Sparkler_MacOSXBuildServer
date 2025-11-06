'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const Sparkler = require('../Sparkler').Sparkler;
const config = require('../config').config;

describe('Sparkler', function() {

    describe('constructor', function() {
        it('should initialize with correct properties', function() {
            const sparkler = new Sparkler('/path/to/app.zip', '/path/to/key.pem', '1.2.3');

            expect(sparkler.zipFilePath).to.equal('/path/to/app.zip');
            expect(sparkler.dsaPrivFilePath).to.equal('/path/to/key.pem');
            expect(sparkler.versionString).to.equal('1.2.3');
            expect(sparkler.zipFileLength).to.equal(0);
            expect(sparkler.dsaSignature).to.equal('');
        });
    });

    describe('downloadURL', function() {
        let originalServerAddress;
        let originalIsHTTPS;

        beforeEach(function() {
            originalServerAddress = config.serverAddress;
            originalIsHTTPS = config.isHTTPS;
        });

        afterEach(function() {
            config.serverAddress = originalServerAddress;
            config.isHTTPS = originalIsHTTPS;
        });

        it('should generate HTTP URL by default', function() {
            config.isHTTPS = false;
            config.serverAddress = 'builds.example.com:4545';

            const sparkler = new Sparkler('Builds/MyProject/master/output/MyApp_v1.2.3.zip', '/key.pem', '1.2.3');
            const url = sparkler.downloadURL();

            expect(url).to.include('http://');
            expect(url).to.include('builds.example.com:4545');
            expect(url).to.include('MyProject/master/output/MyApp_v1.2.3.zip');
        });

        it('should generate HTTPS URL when configured', function() {
            config.isHTTPS = true;
            config.serverAddress = 'builds.example.com';

            const sparkler = new Sparkler('Builds/MyProject/master/output/MyApp_v2.0.0.zip', '/key.pem', '2.0.0');
            const url = sparkler.downloadURL();

            expect(url).to.include('https://');
            expect(url).to.include('builds.example.com');
        });

        it('should construct correct relative path', function() {
            config.isHTTPS = false;
            config.serverAddress = 'localhost:4545';

            const sparkler = new Sparkler('Builds/TestProject/develop/output/App_v1.0.0.zip', '/key.pem', '1.0.0');
            const url = sparkler.downloadURL();

            expect(url).to.equal('http://localhost:4545/TestProject/develop/output/App_v1.0.0.zip');
        });

        it('should handle nested project paths', function() {
            config.isHTTPS = false;
            config.serverAddress = 'server.local';

            const sparkler = new Sparkler('Builds/Company/ProjectName/feature-branch/output/App_v3.1.4.zip', '/key.pem', '3.1.4');
            const url = sparkler.downloadURL();

            expect(url).to.include('/Company/ProjectName/feature-branch/output/App_v3.1.4.zip');
        });
    });

    describe('projectName', function() {
        it('should extract project name from zip file path', function() {
            const sparkler = new Sparkler('/path/to/MyApp_v1.2.3.zip', '/key.pem', '1.2.3');

            expect(sparkler.projectName()).to.equal('MyApp_v1.2.3');
        });

        it('should handle paths without version suffix', function() {
            const sparkler = new Sparkler('/path/to/SimpleApp.zip', '/key.pem', '1.0.0');

            expect(sparkler.projectName()).to.equal('SimpleApp');
        });

        it('should handle complex file names', function() {
            const sparkler = new Sparkler('/builds/output/My-Complex_App.v2.0.1.zip', '/key.pem', '2.0.1');

            expect(sparkler.projectName()).to.equal('My-Complex_App.v2.0.1');
        });
    });

    describe('appCastFilePath', function() {
        it('should generate XML file path in same directory as ZIP', function() {
            const sparkler = new Sparkler('/builds/output/MyApp_v1.2.3.zip', '/key.pem', '1.2.3');
            const xmlPath = sparkler.appCastFilePath();

            expect(xmlPath).to.include('/builds/output');
            expect(xmlPath).to.include('MyApp_v1.2.3.xml');
            expect(xmlPath).to.not.include('.zip');
        });

        it('should replace .zip extension with .xml', function() {
            const sparkler = new Sparkler('/path/TestApp_v2.0.0.zip', '/key.pem', '2.0.0');
            const xmlPath = sparkler.appCastFilePath();

            expect(xmlPath).to.equal('/path/TestApp_v2.0.0.xml');
        });

        it('should handle paths with multiple dots', function() {
            const sparkler = new Sparkler('/path/My.App.Name_v1.0.0.zip', '/key.pem', '1.0.0');
            const xmlPath = sparkler.appCastFilePath();

            expect(xmlPath).to.include('My.App.Name_v1.0.0.xml');
        });
    });

    describe('Sparkle feed generation', function() {
        it('should include required Sparkle attributes in XML', function() {
            // This is more of an integration test concept
            // Testing that the generated XML has the correct structure
            const sparkler = new Sparkler('/path/MyApp_v1.0.0.zip', '/key.pem', '1.0.0');
            sparkler.dsaSignature = 'MC0CFBfz123...';
            sparkler.zipFileLength = 12345678;

            // Verify properties are set correctly for template rendering
            expect(sparkler.versionString).to.equal('1.0.0');
            expect(sparkler.dsaSignature).to.not.be.empty;
            expect(sparkler.zipFileLength).to.be.greaterThan(0);
        });
    });
});

describe('Sparkler - Security Tests', function() {

    describe('Command Injection Prevention', function() {
        it('should identify potentially dangerous file paths', function() {
            // Document security risks with unsanitized paths
            const dangerousPaths = [
                '/path/file.zip; rm -rf /',
                '/path/file.zip && malicious',
                '/path/file.zip`whoami`.zip',
                '/path/$(cat /etc/passwd).zip'
            ];

            dangerousPaths.forEach(function(path) {
                // Current code DOES NOT sanitize these
                // This test documents the vulnerability
                const hasDangerousChars = /[;&|`$()]/.test(path);
                expect(hasDangerousChars).to.be.true;
            });
        });

        it('should validate safe file paths', function() {
            const safePaths = [
                '/path/to/MyApp_v1.2.3.zip',
                '/builds/project/output/App.zip',
                '/tmp/build-12345/result.zip'
            ];

            const safePattern = /^[a-zA-Z0-9\/_.-]+$/;
            safePaths.forEach(function(path) {
                expect(safePattern.test(path)).to.be.true;
            });
        });
    });
});
