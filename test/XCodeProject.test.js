'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const XCodeProject = require('../XCodeProject').XCodeProject;

describe('XCodeProject', function() {

    describe('constructor', function() {
        it('should initialize with correct properties', function() {
            const buildConfig = {
                plistFilePathRelative: 'Info.plist',
                scehemeName: 'MyScheme'
            };

            const project = new XCodeProject(
                'TestProject',
                'master',
                '/test/project',
                '/test/output',
                buildConfig
            );

            expect(project.projectName).to.equal('TestProject');
            expect(project.branch).to.equal('master');
            expect(project.projectDirectory).to.equal('/test/project');
            expect(project.outputDirectory).to.equal('/test/output');
            expect(project.buildConfig).to.deep.equal(buildConfig);
            expect(project.buildableFilePath).to.equal('');
        });
    });

    describe('versionString', function() {
        it('should format version correctly', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.version = { major: 1, minor: 2, batch: 3 };

            expect(project.versionString()).to.equal('1.2.3');
        });

        it('should handle single digit versions', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.version = { major: 1, minor: 0, batch: 0 };

            expect(project.versionString()).to.equal('1.0.0');
        });

        it('should handle multi-digit versions', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.version = { major: 10, minor: 25, batch: 999 };

            expect(project.versionString()).to.equal('10.25.999');
        });
    });

    describe('zipFileName', function() {
        it('should generate correct zip name for xcodeproj', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/MyApp.xcodeproj';
            project.version = { major: 1, minor: 2, batch: 3 };

            expect(project.zipFileName()).to.equal('MyApp_v1.2.3.zip');
        });

        it('should generate correct zip name for xcworkspace', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/MyApp.xcworkspace';
            project.version = { major: 2, minor: 0, batch: 1 };

            expect(project.zipFileName()).to.equal('MyApp_v2.0.1.zip');
        });

        it('should handle long file names', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/MyVeryLongApplicationName.xcworkspace';
            project.version = { major: 1, minor: 0, batch: 0 };

            expect(project.zipFileName()).to.equal('MyVeryLongApplicationName_v1.0.0.zip');
        });
    });

    describe('isWorkspace', function() {
        it('should return true for xcworkspace files', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/MyApp.xcworkspace';

            expect(project.isWorkspace()).to.be.true;
        });

        it('should return false for xcodeproj files', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/MyApp.xcodeproj';

            expect(project.isWorkspace()).to.be.false;
        });

        it('should return false for other files', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/somefile.txt';

            expect(project.isWorkspace()).to.be.false;
        });
    });

    describe('buildableFileName', function() {
        it('should return just the filename', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/path/to/project/MyApp.xcworkspace';

            expect(project.buildableFileName()).to.equal('MyApp.xcworkspace');
        });

        it('should handle paths with multiple directories', function() {
            const project = new XCodeProject('Test', 'master', '/test', '/output', {});
            project.buildableFilePath = '/very/deep/path/to/project/MyApp.xcodeproj';

            expect(project.buildableFileName()).to.equal('MyApp.xcodeproj');
        });
    });

    describe('updatePlistInfo', function() {
        let project;

        beforeEach(function() {
            project = new XCodeProject('TestApp', 'master', '/test', '/output', {});
            project.version = { major: 1, minor: 2, batch: 3 };
        });

        it('should update CFBundleVersion', function(done) {
            const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<dict>
\t<key>CFBundleVersion</key>
\t<string>1.0.0</string>
</dict>`;

            project.updatePlistInfo(plistContent, function(error, updatedPlist) {
                expect(error).to.be.null;
                expect(updatedPlist).to.include('<string>1.2.3</string>');
                expect(updatedPlist).to.not.include('<string>1.0.0</string>');
                done();
            });
        });

        it('should update CFBundleShortVersionString', function(done) {
            const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<dict>
\t<key>CFBundleShortVersionString</key>
\t<string>1.0</string>
</dict>`;

            project.updatePlistInfo(plistContent, function(error, updatedPlist) {
                expect(error).to.be.null;
                expect(updatedPlist).to.include('<string>1.2.3</string>');
                done();
            });
        });

        it('should update SUFeedURL with correct format', function(done) {
            const config = require('../config').config;
            config.serverAddress = 'builds.example.com:4545';

            const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<dict>
\t<key>SUFeedURL</key>
\t<string>http://old.url/feed</string>
</dict>`;

            project.updatePlistInfo(plistContent, function(error, updatedPlist) {
                expect(error).to.be.null;
                expect(updatedPlist).to.include('http://builds.example.com:4545/feed');
                expect(updatedPlist).to.include('projectName=TestApp');
                expect(updatedPlist).to.include('branchName=master');
                expect(updatedPlist).to.include('&amp;');
                done();
            });
        });

        it('should handle multiple version keys in plist', function(done) {
            const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<dict>
\t<key>CFBundleVersion</key>
\t<string>0.0.1</string>
\t<key>CFBundleShortVersionString</key>
\t<string>0.0.1</string>
</dict>`;

            project.updatePlistInfo(plistContent, function(error, updatedPlist) {
                expect(error).to.be.null;
                const versionMatches = updatedPlist.match(/<string>1\.2\.3<\/string>/g);
                expect(versionMatches).to.have.lengthOf(2);
                done();
            });
        });

        it('should preserve other plist content', function(done) {
            const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<dict>
\t<key>CFBundleName</key>
\t<string>MyApp</string>
\t<key>CFBundleVersion</key>
\t<string>1.0.0</string>
\t<key>CFBundleIdentifier</key>
\t<string>com.example.myapp</string>
</dict>`;

            project.updatePlistInfo(plistContent, function(error, updatedPlist) {
                expect(error).to.be.null;
                expect(updatedPlist).to.include('<key>CFBundleName</key>');
                expect(updatedPlist).to.include('<string>MyApp</string>');
                expect(updatedPlist).to.include('<key>CFBundleIdentifier</key>');
                expect(updatedPlist).to.include('<string>com.example.myapp</string>');
                done();
            });
        });
    });
});
