const fs = require('fs');
const path = require('path');
const {test, expect} = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test.describe('security dependency upgrades', () => {
  test('removes the deprecated Slack SDK and uses built-in HTTPS', () => {
    const dependencies = require(path.join(ROOT, 'package.json')).dependencies;
    const helper = read('api/lib/utils.js');

    expect(dependencies['@slack/client']).toBeUndefined();
    expect(helper).toContain("require('https')");
    expect(helper).toContain('https.request(url');
    expect(helper).toContain("'Content-Type': 'application/json'");
  });

  test('uses the callback required by modern Passport logout', () => {
    const controller = read('api/controllers/AuthController.js');
    expect(controller).toMatch(/request\.logout\(function\(error\)/);
    expect(controller).toContain("response.serverError(error)");
  });

  test('uses stateless Passport login and normalizes Waterline associations', () => {
    const authController = read('api/controllers/AuthController.js');
    const userController = read('api/controllers/UserController.js');
    const nodeController = read('api/controllers/KongNodeController.js');

    expect(authController).toContain('request.login(user, {session: false}');
    expect(userController).toContain('if (_.isObject(user.node)) user.node = user.node.id;');
    expect(nodeController).toContain('return res.created(_node[0]);');
  });

  test('pins the audited direct dependency upgrades', () => {
    const dependencies = require(path.join(ROOT, 'package.json')).dependencies;
    expect(dependencies.passport).toBe('^0.7.0');
    expect(dependencies.validator).toBe('^13.15.35');
    expect(dependencies.grunt).toBeUndefined();
    expect(dependencies.bower).toBeUndefined();
    expect(dependencies.webpack).toBe('5.111.1');
    expect(dependencies.sass).toBe('^1.105.1');
    expect(dependencies['node-sass']).toBeUndefined();
    expect(dependencies.unirest).toBeUndefined();
    expect(dependencies.ip).toBeUndefined();
    expect(dependencies['sails-sqlserver']).toBeUndefined();
    expect(dependencies.uuid).toBe('^11.1.1');
    expect(dependencies.jsonwebtoken).toBe('^9.0.2');
    expect(dependencies['passport-ldapauth']).toBe('^3.0.1');
    expect(dependencies.terser).toBe('5.51.4');

    const overrides = require(path.join(ROOT, 'package.json')).overrides;
    expect(overrides.mongodb).toBe('7.10.0');
    expect(overrides['cross-spawn']).toBe('7.1.1');
    expect(overrides['engine.io']).toBe('6.6.13');
    expect(overrides.ws).toBe('8.23.2');
    expect(overrides['follow-redirects']).toBe('1.16.3');
    expect(overrides.qs).toBe('6.17.2');
  });

  test('Mongo models keep a Waterline primary key mapped to MongoDB _id', () => {
    const models = [
      'ApiHealthCheck', 'EmailTransport', 'KongNode', 'KongServices',
      'NetdataConnection', 'Passport', 'Settings', 'Snapshot',
      'SnapshotSchedule', 'UpstreamAlert', 'User'
    ];

    for (const model of models) {
      const source = read(`api/models/${model}.js`);
      expect(source).not.toMatch(/delete\s+\w+\.attributes\.id/);
      expect(source).toContain("{type: 'string', columnName: '_id'}");
    }
  });

  test('vendors patched legacy browser distributions without duplicate Bootstrap code', () => {
    expect(read('assets/vendor/legacy/jquery/dist/jquery.js')).toContain('jQuery JavaScript Library v3.7.1');
    expect(read('assets/vendor/legacy/angular/angular.js')).toContain('AngularJS v1.8.3');
    expect(read('assets/vendor/legacy/bootstrap/dist/js/bootstrap.js')).toContain('Bootstrap v3.4.1');
    expect(read('assets/vendor/legacy/angular-ui-router/release/angular-ui-router.js')).toContain('@version v0.4.3');
    expect(read('assets/vendor/legacy/moment/moment.js')).toContain('version : 2.31.0');
    expect(() => read('assets/vendor/legacy/bootswatch-dist/js/bootstrap.js')).toThrow();

    const webpack = read('webpack.config.js');
    expect(webpack).not.toContain("'bootswatch-dist/js/bootstrap.js'");

    const app = read('assets/js/app/app.js');
    expect(app).toContain('$qProvider.errorOnUnhandledRejections(false)');
  });
});
