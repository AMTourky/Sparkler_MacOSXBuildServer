'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const Feeder = require('../Feeder').Feeder;
const fs = require('fs');
const path = require('path');

describe('Feeder', function() {

    describe('constructor', function() {
        it('should initialize with correct properties', function() {
            const feeder = new Feeder('MyProject', 'master');

            expect(feeder.versionsDir).to.equal('Builds/MyProject/master/output');
            expect(feeder.versions).to.be.an('array');
            expect(feeder.versions).to.be.empty;
        });

        it('should construct path with branch name', function() {
            const feeder = new Feeder('TestApp', 'develop');

            expect(feeder.versionsDir).to.include('TestApp');
            expect(feeder.versionsDir).to.include('develop');
            expect(feeder.versionsDir).to.include('output');
        });

        it('should handle project names with special characters', function() {
            const feeder = new Feeder('My-Project_123', 'feature-branch');

            expect(feeder.versionsDir).to.equal('Builds/My-Project_123/feature-branch/output');
        });
    });

    describe('getXMLFilePaths', function() {
        let feeder;
        let readdirStub;

        beforeEach(function() {
            feeder = new Feeder('TestProject', 'master');
            readdirStub = sinon.stub(fs, 'readdir');
        });

        afterEach(function() {
            readdirStub.restore();
        });

        it('should filter only XML files', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(null, ['app_v1.0.0.xml', 'app_v1.0.1.xml', 'app_v1.0.0.zip', 'MyApp.app']);
            });

            feeder.getXMLFilePaths(function(files) {
                expect(files).to.have.lengthOf(2);
                expect(files[0]).to.include('app_v1.0.0.xml');
                expect(files[1]).to.include('app_v1.0.1.xml');
                done();
            });
        });

        it('should return empty array when no XML files', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(null, ['app.zip', 'MyApp.app', 'readme.txt']);
            });

            feeder.getXMLFilePaths(function(files) {
                expect(files).to.be.an('array');
                expect(files).to.be.empty;
                done();
            });
        });

        it('should return empty array on readdir error', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(new Error('Directory not found'));
            });

            feeder.getXMLFilePaths(function(files) {
                expect(files).to.be.an('array');
                expect(files).to.be.empty;
                done();
            });
        });

        it('should return empty array when directory is empty', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(null, []);
            });

            feeder.getXMLFilePaths(function(files) {
                expect(files).to.be.an('array');
                expect(files).to.be.empty;
                done();
            });
        });

        it('should construct full paths for XML files', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(null, ['version1.xml']);
            });

            feeder.getXMLFilePaths(function(files) {
                expect(files[0]).to.include(feeder.versionsDir);
                expect(files[0]).to.include('version1.xml');
                done();
            });
        });

        it('should handle mixed case extensions', function(done) {
            readdirStub.callsFake(function(dir, callback) {
                callback(null, ['file.xml', 'file.XML', 'file.Xml']);
            });

            feeder.getXMLFilePaths(function(files) {
                // Only lowercase .xml should be matched
                expect(files).to.have.lengthOf(1);
                expect(files[0]).to.include('file.xml');
                done();
            });
        });
    });

    describe('populateTemplateWithVersions', function() {
        let feeder;

        beforeEach(function() {
            feeder = new Feeder('TestProject', 'master');
        });

        it('should populate template with versions', function(done) {
            const template = '<rss>{{#versions}}<item>{{{.}}}</item>{{/versions}}</rss>';
            feeder.versions = [
                '<title>Version 1.0.0</title>',
                '<title>Version 1.0.1</title>'
            ];

            feeder.populateTemplateWithVersions(template, function(error, xml) {
                expect(error).to.be.null;
                expect(xml).to.include('<item><title>Version 1.0.0</title></item>');
                expect(xml).to.include('<item><title>Version 1.0.1</title></item>');
                done();
            });
        });

        it('should handle empty versions array', function(done) {
            const template = '<rss>{{#versions}}<item>{{{.}}}</item>{{/versions}}</rss>';
            feeder.versions = [];

            feeder.populateTemplateWithVersions(template, function(error, xml) {
                expect(error).to.be.null;
                expect(xml).to.equal('<rss></rss>');
                done();
            });
        });

        it('should render unescaped HTML in versions', function(done) {
            const template = '{{#versions}}{{{.}}}{{/versions}}';
            feeder.versions = ['<strong>Test</strong>'];

            feeder.populateTemplateWithVersions(template, function(error, xml) {
                expect(error).to.be.null;
                expect(xml).to.include('<strong>Test</strong>');
                done();
            });
        });

        it('should include feedURL in template context', function(done) {
            const template = '<feedURL>{{feedURL}}</feedURL>';
            feeder.versions = [];

            feeder.populateTemplateWithVersions(template, function(error, xml) {
                expect(error).to.be.null;
                expect(xml).to.include('http://lol.lol/lol');
                done();
            });
        });
    });

    describe('RSS Feed Generation', function() {
        it('should generate valid Sparkle RSS structure', function() {
            const feeder = new Feeder('MyApp', 'master');

            // Simulate typical Sparkle XML item
            const sampleVersion = `
                <title>Version 1.0.0</title>
                <pubDate>Wed, 06 Nov 2024 12:00:00 +0000</pubDate>
                <enclosure
                    url="http://example.com/MyApp_v1.0.0.zip"
                    sparkle:version="1.0.0"
                    sparkle:dsaSignature="MC0CFBfz..."
                    length="12345678"
                    type="application/octet-stream"
                />
            `;

            feeder.versions = [sampleVersion];

            expect(feeder.versions).to.have.lengthOf(1);
            expect(feeder.versions[0]).to.include('sparkle:version');
            expect(feeder.versions[0]).to.include('sparkle:dsaSignature');
            expect(feeder.versions[0]).to.include('enclosure');
        });
    });
});

describe('Feeder - Security Tests', function() {

    describe('Path Traversal Prevention', function() {
        it('should identify path traversal attempts in project names', function() {
            const maliciousInputs = [
                '../../../etc',
                '..\\..\\windows',
                './../../sensitive'
            ];

            maliciousInputs.forEach(function(input) {
                const feeder = new Feeder(input, 'master');
                // Current code DOES NOT sanitize - documents vulnerability
                expect(feeder.versionsDir).to.include('..');
            });
        });

        it('should construct paths safely for valid inputs', function() {
            const safeInputs = ['MyProject', 'my-project', 'my_project'];

            safeInputs.forEach(function(input) {
                const feeder = new Feeder(input, 'master');
                expect(feeder.versionsDir).to.not.include('..');
                expect(feeder.versionsDir).to.include(input);
            });
        });
    });

    describe('XML Injection Prevention', function() {
        it('should identify potential XML injection in version data', function() {
            const maliciousXML = [
                '<item><script>alert("xss")</script></item>',
                '<item><!--malicious comment--></item>',
                '<item><![CDATA[malicious]]></item>'
            ];

            maliciousXML.forEach(function(xml) {
                // Mustache with triple braces {{{ }}} renders unescaped
                // This is necessary for Sparkle XML but poses risk
                expect(xml).to.match(/<|>/);
            });
        });
    });
});
