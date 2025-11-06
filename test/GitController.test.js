'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const GitController = require('../GitController').GitController;
const { exec } = require('child_process');

describe('GitController', function() {

    describe('constructor', function() {
        it('should initialize with correct properties', function() {
            const git = new GitController('/test/dir', 'git@github.com:user/repo.git', 'master');

            expect(git.directory).to.equal('/test/dir');
            expect(git.repoDirectory).to.equal('/test/dir');
            expect(git.repoURL).to.equal('git@github.com:user/repo.git');
            expect(git.branchName).to.equal('master');
        });
    });

    describe('executeCommand', function() {
        let git;
        let execStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
        });

        afterEach(function() {
            if (execStub) {
                execStub.restore();
            }
        });

        it('should execute command with correct working directory', function(done) {
            git.executeCommand('echo test', function(error, stdout) {
                expect(stdout).to.include('test');
                done();
            });
        });

        it('should handle command errors', function(done) {
            git.executeCommand('exit 1', function(error, stdout) {
                expect(error).to.exist;
                done();
            });
        });
    });

    describe('getCurrentCommitID', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return commit ID without whitespace', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, 'abc123def456  \n  ');
            });

            git.getCurrentCommitID(function(error, commitID) {
                expect(error).to.be.null;
                expect(commitID).to.equal('abc123def456');
                done();
            });
        });

        it('should handle errors', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(new Error('Git error'));
            });

            git.getCurrentCommitID(function(error, commitID) {
                expect(error).to.exist;
                expect(error.message).to.equal('Git error');
                done();
            });
        });
    });

    describe('getCommitIDWithTag', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return commit ID for valid tag', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, '  xyz789abc123  \n');
            });

            git.getCommitIDWithTag('v1.0.0', function(error, commitID) {
                expect(error).to.be.null;
                expect(commitID).to.equal('xyz789abc123');
                expect(execCommandStub.calledWith('git rev-list -1 v1.0.0')).to.be.true;
                done();
            });
        });

        it('should return empty string on error', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(new Error('Tag not found'));
            });

            git.getCommitIDWithTag('nonexistent', function(error, commitID) {
                expect(error).to.be.null;
                expect(commitID).to.equal('');
                done();
            });
        });
    });

    describe('getLastTag', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return trimmed tag', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, '  v1.2.3  \n');
            });

            git.getLastTag(function(error, tag) {
                expect(error).to.be.null;
                expect(tag).to.equal('v1.2.3');
                done();
            });
        });

        it('should return empty string if no tags', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(new Error('No tags'));
            });

            git.getLastTag(function(error, tag) {
                expect(error).to.be.null;
                expect(tag).to.equal('');
                done();
            });
        });
    });

    describe('getLastTagForCurrentBranch', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'develop');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return most recent branch-specific tag', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, 'develop_build_version{1.2.5}\ndevelop_build_version{1.2.4}\n');
            });

            git.getLastTagForCurrentBranch(function(error, tag) {
                expect(error).to.be.null;
                expect(tag).to.equal('develop_build_version{1.2.5}');
                done();
            });
        });

        it('should return empty string if no tags', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, '');
            });

            git.getLastTagForCurrentBranch(function(error, tag) {
                expect(error).to.be.null;
                expect(tag).to.equal('');
                done();
            });
        });

        it('should handle single tag', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, 'develop_build_version{1.0.0}\n');
            });

            git.getLastTagForCurrentBranch(function(error, tag) {
                expect(error).to.be.null;
                expect(tag).to.equal('develop_build_version{1.0.0}');
                done();
            });
        });
    });

    describe('getCurrentRepoURL', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return trimmed URL', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, '  git@github.com:user/repo.git  \n');
            });

            git.getCurrentRepoURL(function(error, url) {
                expect(error).to.be.null;
                expect(url).to.equal('git@github.com:user/repo.git');
                done();
            });
        });

        it('should return null on error', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(new Error('Not a git repo'));
            });

            git.getCurrentRepoURL(function(error, url) {
                expect(error).to.be.null;
                expect(url).to.be.null;
                done();
            });
        });
    });

    describe('getCurrentBranchName', function() {
        let git;
        let execCommandStub;

        beforeEach(function() {
            git = new GitController('/test/dir', 'git@test.com:repo.git', 'master');
            execCommandStub = sinon.stub(git, 'executeCommand');
        });

        afterEach(function() {
            execCommandStub.restore();
        });

        it('should return trimmed branch name', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(null, '  feature-branch  \n');
            });

            git.getCurrentBranchName(function(error, branch) {
                expect(error).to.be.null;
                expect(branch).to.equal('feature-branch');
                done();
            });
        });

        it('should return null on error', function(done) {
            execCommandStub.callsFake(function(cmd, callback) {
                callback(new Error('Not a git repo'));
            });

            git.getCurrentBranchName(function(error, branch) {
                expect(error).to.be.null;
                expect(branch).to.be.null;
                done();
            });
        });
    });
});
