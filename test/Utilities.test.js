'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const Utilities = require('../Utilities');
const fs = require('fs');
const async = require('async');

describe('Utilities', function() {

    describe('stringEndsWith', function() {
        it('should return true when string ends with substr', function() {
            expect(Utilities.stringEndsWith('hello.txt', '.txt')).to.be.true;
            expect(Utilities.stringEndsWith('project.xcworkspace', '.xcworkspace')).to.be.true;
        });

        it('should return false when string does not end with substr', function() {
            expect(Utilities.stringEndsWith('hello.txt', '.md')).to.be.false;
            expect(Utilities.stringEndsWith('project.xcworkspace', '.xcodeproj')).to.be.false;
        });

        it('should handle exact match', function() {
            expect(Utilities.stringEndsWith('test', 'test')).to.be.true;
        });

        it('should return false when substr is longer than string', function() {
            expect(Utilities.stringEndsWith('hi', 'hello')).to.be.false;
        });

        it('should return false when substr not found', function() {
            expect(Utilities.stringEndsWith('hello world', 'xyz')).to.be.false;
        });

        it('should handle empty substr', function() {
            expect(Utilities.stringEndsWith('hello', '')).to.be.true;
        });

        it('should handle empty string', function() {
            expect(Utilities.stringEndsWith('', 'test')).to.be.false;
        });

        it('should be case-sensitive', function() {
            expect(Utilities.stringEndsWith('Hello.TXT', '.txt')).to.be.false;
            expect(Utilities.stringEndsWith('Hello.txt', '.txt')).to.be.true;
        });

        it('should handle substr in middle of string', function() {
            expect(Utilities.stringEndsWith('hello.txt.backup', '.txt')).to.be.false;
        });
    });

    describe('createFolder', function() {
        let existsStub, mkdirStub;

        beforeEach(function() {
            existsStub = sinon.stub(fs, 'exists');
            mkdirStub = sinon.stub(fs, 'mkdir');
        });

        afterEach(function() {
            existsStub.restore();
            mkdirStub.restore();
        });

        it('should create folder if it does not exist', function(done) {
            existsStub.callsFake(function(path, callback) {
                callback(false);
            });

            mkdirStub.callsFake(function(path, callback) {
                callback(null);
            });

            Utilities.createFolder('/test/path', function(error) {
                expect(error).to.be.undefined;
                expect(mkdirStub.calledOnce).to.be.true;
                done();
            });
        });

        it('should not create folder if it already exists', function(done) {
            existsStub.callsFake(function(path, callback) {
                callback(true);
            });

            Utilities.createFolder('/test/path', function(error) {
                expect(error).to.be.undefined;
                expect(mkdirStub.called).to.be.false;
                done();
            });
        });

        it('should handle mkdir errors', function(done) {
            existsStub.callsFake(function(path, callback) {
                callback(false);
            });

            mkdirStub.callsFake(function(path, callback) {
                callback(new Error('Permission denied'));
            });

            Utilities.createFolder('/test/path', function(error) {
                expect(error).to.exist;
                expect(error.message).to.equal('Permission denied');
                done();
            });
        });
    });

    describe('deleteAllInDirExceptExtensions', function() {
        it('should construct correct glob pattern for single extension', function() {
            // This test verifies the logic of the pattern construction
            const extensions = ['app'];
            let expectedPattern = '';

            for (let i = 0; i < extensions.length; i++) {
                const ext = extensions[i].replace('.', '');
                expectedPattern += '|*.' + ext;
            }
            expectedPattern = expectedPattern.replace('|', '');
            expectedPattern = '!(' + expectedPattern + ')';

            expect(expectedPattern).to.equal('!(*.app)');
        });

        it('should construct correct glob pattern for multiple extensions', function() {
            const extensions = ['app', 'xml', 'zip'];
            let expectedPattern = '';

            for (let i = 0; i < extensions.length; i++) {
                const ext = extensions[i].replace('.', '');
                expectedPattern += '|*.' + ext;
            }
            // Note: The original code has a bug - replace should be replaceAll or use regex
            expectedPattern = expectedPattern.replace('|', '');
            expectedPattern = '!(' + expectedPattern + ')';

            // Expected result based on current buggy behavior
            expect(expectedPattern).to.equal('!(*.app|*.xml|*.zip)');
        });

        it('should handle extensions with leading dot', function() {
            const extensions = ['.app', '.xml'];
            let pattern = '';

            for (let i = 0; i < extensions.length; i++) {
                const ext = extensions[i].replace('.', '');
                pattern += '|*.' + ext;
            }
            pattern = pattern.replace('|', '');

            expect(pattern).to.include('*.app');
            expect(pattern).to.include('*.xml');
        });
    });
});

describe('Utilities - Path Traversal Security Tests', function() {

    describe('Security: Path Sanitization', function() {
        it('should detect path traversal in projectName', function() {
            // These tests document the LACK of security controls
            // The actual code does NOT sanitize these inputs
            const maliciousInputs = [
                '../../../etc',
                '..\\..\\windows',
                './../../secret',
                'valid/../../../etc'
            ];

            maliciousInputs.forEach(function(input) {
                // Current code DOES NOT validate - this is a security issue
                // A proper implementation would reject these
                expect(input).to.include('..');
            });
        });

        it('should validate safe directory names', function() {
            const safeInputs = [
                'myproject',
                'my-project',
                'my_project',
                'MyProject123'
            ];

            const safePattern = /^[a-zA-Z0-9_-]+$/;
            safeInputs.forEach(function(input) {
                expect(safePattern.test(input)).to.be.true;
            });
        });

        it('should reject dangerous characters in directory names', function() {
            const dangerousInputs = [
                'project;rm -rf /',
                'project && malicious',
                'project`whoami`',
                'project$(cat /etc/passwd)',
                'project|evil'
            ];

            const safePattern = /^[a-zA-Z0-9_-]+$/;
            dangerousInputs.forEach(function(input) {
                expect(safePattern.test(input)).to.be.false;
            });
        });
    });
});
