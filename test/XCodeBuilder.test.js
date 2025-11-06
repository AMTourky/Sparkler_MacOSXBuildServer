'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const XCodeBuilder = require('../XCodeBuilder').XCodeBuilder;

describe('XCodeBuilder', function() {

    describe('versionFromTag', function() {
        let builder;

        beforeEach(function() {
            builder = new XCodeBuilder('TestProject', 'master', false, false, true);
        });

        it('should parse valid version tag correctly', function() {
            const tag = 'master_build_version{1.2.3}';
            const version = builder.versionFromTag(tag);

            expect(version).to.deep.equal({
                major: '1',
                minor: '2',
                batch: '3'
            });
        });

        it('should handle tag with underscores in branch name', function() {
            const tag = 'feature_branch_build_version{2.5.10}';
            const version = builder.versionFromTag(tag);

            expect(version).to.deep.equal({
                major: '2',
                minor: '5',
                batch: '10'
            });
        });

        it('should return default version for empty tag', function() {
            const version = builder.versionFromTag('');

            expect(version).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 0
            });
        });

        it('should return default version for null tag', function() {
            const version = builder.versionFromTag(null);

            expect(version).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 0
            });
        });

        it('should return default version for malformed tag', function() {
            const version = builder.versionFromTag('invalid_tag');

            expect(version).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 0
            });
        });

        it('should return default version for tag without closing brace', function() {
            const version = builder.versionFromTag('master_build_version{1.2.3');

            expect(version).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 0
            });
        });

        it('should return default version for tag with empty version', function() {
            const version = builder.versionFromTag('master_build_version{}');

            expect(version).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 0
            });
        });
    });

    describe('tagFromVersion', function() {
        let builder;

        beforeEach(function() {
            builder = new XCodeBuilder('TestProject', 'develop', false, false, true);
        });

        it('should create valid tag from version', function() {
            const version = { major: 1, minor: 2, batch: 3 };
            const tag = builder.tagFromVersion(version);

            expect(tag).to.equal('develop_build_version{1.2.3}');
        });

        it('should handle version with zeros', function() {
            const version = { major: 0, minor: 0, batch: 1 };
            const tag = builder.tagFromVersion(version);

            expect(tag).to.equal('develop_build_version{0.0.1}');
        });

        it('should handle version with large numbers', function() {
            const version = { major: 10, minor: 25, batch: 999 };
            const tag = builder.tagFromVersion(version);

            expect(tag).to.equal('develop_build_version{10.25.999}');
        });

        it('should include branch name in tag', function() {
            builder.branchName = 'feature-xyz';
            const version = { major: 1, minor: 0, batch: 0 };
            const tag = builder.tagFromVersion(version);

            expect(tag).to.equal('feature-xyz_build_version{1.0.0}');
        });
    });

    describe('incrementedVersion', function() {
        let builder;

        beforeEach(function() {
            builder = new XCodeBuilder('TestProject', 'master', false, false, true);
            builder.currentVersion = { major: 1, minor: 2, batch: 5 };
        });

        it('should increment batch version by default', function() {
            builder.isBatch = true;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: 1,
                minor: 2,
                batch: 6
            });
        });

        it('should increment minor version and reset batch', function() {
            builder.isMinor = true;
            builder.isBatch = false;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: 1,
                minor: 3,
                batch: 0
            });
        });

        it('should increment major version and reset minor and batch', function() {
            builder.isMajor = true;
            builder.isMinor = false;
            builder.isBatch = false;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: 2,
                minor: 0,
                batch: 0
            });
        });

        it('should handle string version numbers', function() {
            builder.currentVersion = { major: '1', minor: '2', batch: '5' };
            builder.isBatch = true;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: '1',
                minor: '2',
                batch: 6  // parseInt converts to number
            });
        });

        it('should handle version starting at 0.0.0', function() {
            builder.currentVersion = { major: 0, minor: 0, batch: 0 };
            builder.isBatch = true;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: 0,
                minor: 0,
                batch: 1
            });
        });

        it('should prioritize major over minor when both are true', function() {
            builder.isMajor = true;
            builder.isMinor = true;
            builder.isBatch = false;
            const newVersion = builder.incrementedVersion();

            expect(newVersion).to.deep.equal({
                major: 2,
                minor: 0,
                batch: 0
            });
        });
    });

    describe('loadBuildConfig', function() {
        let builder;

        beforeEach(function() {
            builder = new XCodeBuilder('TestProject', 'master', false, false, true);
            builder.projectDirectory = '/test/path';
        });

        it('should return empty object if config file does not exist', function() {
            const config = builder.loadBuildConfig();
            expect(config).to.deep.equal({});
        });

        it('should return empty object on require error', function() {
            builder.projectDirectory = '/nonexistent/path';
            const config = builder.loadBuildConfig();
            expect(config).to.deep.equal({});
        });
    });

    describe('privDSAFilePath', function() {
        let builder;

        beforeEach(function() {
            builder = new XCodeBuilder('TestProject', 'master', false, false, true);
            builder.projectDirectory = '/test/project';
        });

        it('should use default dsa_priv.pem if not in config', function() {
            builder.buildConfig = {};
            const path = builder.privDSAFilePath();

            expect(path).to.include('dsa_priv.pem');
            expect(path).to.include('/test/project');
        });

        it('should use custom DSA file from config', function() {
            builder.buildConfig = { dsaFileName: 'custom_key.pem' };
            const path = builder.privDSAFilePath();

            expect(path).to.include('custom_key.pem');
            expect(path).to.include('/test/project');
        });
    });

    describe('constructor', function() {
        it('should initialize with correct properties', function() {
            const builder = new XCodeBuilder('MyProject', 'develop', true, false, false);

            expect(builder.projectName).to.equal('MyProject');
            expect(builder.branchName).to.equal('develop');
            expect(builder.isMajor).to.be.true;
            expect(builder.isMinor).to.be.false;
            expect(builder.isBatch).to.be.false;
            expect(builder.projectDirectory).to.equal('');
            expect(builder.gitController).to.be.null;
            expect(builder.xcodeProject).to.be.null;
        });

        it('should initialize version objects', function() {
            const builder = new XCodeBuilder('MyProject', 'develop', false, false, true);

            expect(builder.currentVersion).to.be.an('object');
            expect(builder.newVersion).to.be.an('object');
        });
    });
});
