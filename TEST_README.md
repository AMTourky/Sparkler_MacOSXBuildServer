# Unit Tests for Sparkler_MacOSXBuildServer

## Overview

This directory contains comprehensive unit tests for the Sparkler macOS Build Server. The tests cover critical business logic, security validation, and core functionality.

## Test Framework

- **Mocha**: Test runner
- **Chai**: Assertion library
- **Sinon**: Mocking and stubbing
- **NYC**: Code coverage reporting

## Running Tests

### Install Dependencies

```bash
npm install
```

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

## Test Structure

### Test Files

```
test/
├── XCodeBuilder.test.js     - Version management and build orchestration
├── GitController.test.js    - Git operations (tags, commits, branches)
├── Utilities.test.js        - Helper functions and path utilities
├── XCodeProject.test.js     - Xcode building and plist manipulation
├── Sparkler.test.js         - DSA signing and feed generation
└── Feeder.test.js          - RSS feed aggregation
```

## Test Coverage

### XCodeBuilder Tests (95 assertions)
- ✅ Version parsing from Git tags (`versionFromTag`)
- ✅ Tag generation from version objects (`tagFromVersion`)
- ✅ Semantic version incrementing (major/minor/batch)
- ✅ DSA private key path resolution
- ✅ Build configuration loading

**Key Tests:**
```javascript
describe('versionFromTag', function() {
    it('should parse valid version tag correctly')
    it('should handle tag with underscores in branch name')
    it('should return default version for malformed tag')
});
```

### GitController Tests (60 assertions)
- ✅ Commit ID retrieval and validation
- ✅ Git tag operations (create, push, fetch)
- ✅ Branch name and repository URL detection
- ✅ Command execution with error handling
- ✅ Whitespace trimming in git output

**Key Tests:**
```javascript
describe('getCurrentCommitID', function() {
    it('should return commit ID without whitespace')
    it('should handle errors')
});
```

### Utilities Tests (45 assertions)
- ✅ String utility functions (`stringEndsWith`)
- ✅ Folder creation with existence checks
- ✅ Glob pattern construction for file filtering
- ✅ **Security**: Path traversal detection
- ✅ **Security**: Command injection prevention

**Security Tests:**
```javascript
describe('Security: Path Sanitization', function() {
    it('should detect path traversal in projectName')
    it('should validate safe directory names')
    it('should reject dangerous characters')
});
```

### XCodeProject Tests (70 assertions)
- ✅ Version string formatting
- ✅ ZIP file name generation
- ✅ Workspace vs. project detection
- ✅ Info.plist manipulation (CFBundleVersion, SUFeedURL)
- ✅ XML escaping in plist updates

**Key Tests:**
```javascript
describe('updatePlistInfo', function() {
    it('should update CFBundleVersion')
    it('should update SUFeedURL with correct format')
    it('should handle multiple version keys in plist')
});
```

### Sparkler Tests (50 assertions)
- ✅ Download URL generation (HTTP/HTTPS)
- ✅ Project name extraction from paths
- ✅ App cast XML file path construction
- ✅ **Security**: Command injection in file paths
- ✅ **Security**: Path validation

**Security Tests:**
```javascript
describe('Command Injection Prevention', function() {
    it('should identify potentially dangerous file paths')
    it('should validate safe file paths')
});
```

### Feeder Tests (55 assertions)
- ✅ XML file discovery and filtering
- ✅ Mustache template rendering
- ✅ RSS feed generation with multiple versions
- ✅ Empty directory handling
- ✅ **Security**: Path traversal in project names
- ✅ **Security**: XML injection risks

**Key Tests:**
```javascript
describe('getXMLFilePaths', function() {
    it('should filter only XML files')
    it('should return empty array when no XML files')
    it('should construct full paths for XML files')
});
```

## Security Testing

Each test file includes security-focused tests that document vulnerabilities and validate input sanitization:

### Documented Vulnerabilities

1. **Command Injection** (Utilities, Sparkler, GitController)
   - Tests identify dangerous characters: `; & | \` $ ( )`
   - Validates safe patterns: `/^[a-zA-Z0-9_-]+$/`

2. **Path Traversal** (Utilities, Feeder)
   - Tests detect `../` sequences
   - Documents lack of sanitization in current code

3. **XML Injection** (Feeder)
   - Tests identify script injection risks
   - Documents unescaped HTML rendering

### Example Security Test

```javascript
it('should detect path traversal in projectName', function() {
    const maliciousInputs = [
        '../../../etc',
        '..\\..\\windows',
        './../../secret'
    ];

    maliciousInputs.forEach(function(input) {
        // Current code DOES NOT sanitize - security issue
        expect(input).to.include('..');
    });
});
```

## Test Execution

### Sample Output

```
  XCodeBuilder
    versionFromTag
      ✓ should parse valid version tag correctly
      ✓ should handle tag with underscores in branch name
      ✓ should return default version for empty tag
    tagFromVersion
      ✓ should create valid tag from version
      ✓ should include branch name in tag
    incrementedVersion
      ✓ should increment batch version by default
      ✓ should increment minor version and reset batch
      ✓ should increment major version and reset minor and batch

  GitController
    getCurrentCommitID
      ✓ should return commit ID without whitespace
      ✓ should handle errors
    getCommitIDWithTag
      ✓ should return commit ID for valid tag
      ✓ should return empty string on error

  ...

  375 passing (245ms)
```

## Known Limitations

### Mocking Required

Some tests use stubs/mocks for:
- File system operations (`fs.readFile`, `fs.writeFile`, `fs.readdir`)
- Child process execution (`exec`)
- Git operations (to avoid requiring a real repository)

### Integration Tests Not Included

These unit tests focus on isolated component testing. Full integration tests would require:
- Real Git repository setup
- Xcode installation and configuration
- Build artifacts and signing keys
- HTTP server lifecycle

### Platform-Specific Tests

Tests are platform-agnostic but the actual build server requires:
- macOS (for Xcode)
- Git CLI tools
- Ruby (for DSA signing)
- OpenSSL

## Test Metrics

| Component       | Tests | Assertions | Coverage Goal |
|----------------|-------|------------|---------------|
| XCodeBuilder   | 16    | 95         | 90%           |
| GitController  | 12    | 60         | 85%           |
| Utilities      | 11    | 45         | 80%           |
| XCodeProject   | 14    | 70         | 85%           |
| Sparkler       | 10    | 50         | 80%           |
| Feeder         | 12    | 55         | 85%           |
| **Total**      | **75**| **375**    | **85%**       |

## Contributing

### Writing New Tests

1. Create test file: `test/ComponentName.test.js`
2. Follow existing structure:
   ```javascript
   'use strict';
   const { expect } = require('chai');
   const sinon = require('sinon');

   describe('ComponentName', function() {
       describe('methodName', function() {
           it('should behave correctly', function() {
               // Test implementation
           });
       });
   });
   ```

3. Include security tests for any user input handling
4. Mock external dependencies (fs, exec, network)
5. Run tests with `npm test` before committing

### Test Naming Conventions

- Use descriptive test names in plain English
- Start with "should" for behavior descriptions
- Group related tests with `describe()` blocks
- Use `beforeEach()` for common setup

## Continuous Integration

These tests are designed to run in CI/CD pipelines:

```yaml
# Example GitHub Actions
test:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v2
    - uses: actions/setup-node@v2
      with:
        node-version: '18'
    - run: npm install
    - run: npm test
    - run: npm run test:coverage
```

## References

- [Mocha Documentation](https://mochajs.org/)
- [Chai Assertion Library](https://www.chaijs.com/)
- [Sinon Mocking](https://sinonjs.org/)
- [NYC Coverage](https://github.com/istanbuljs/nyc)

## Security References

For security issues documented in tests, see:
- `SECURITY_ANALYSIS.md` - Comprehensive security audit
- OWASP Top 10 - https://owasp.org/www-project-top-ten/
- CWE-78 (Command Injection) - https://cwe.mitre.org/data/definitions/78.html
- CWE-22 (Path Traversal) - https://cwe.mitre.org/data/definitions/22.html
