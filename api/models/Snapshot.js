'use strict';

var _ = require('lodash');

/**
 * KongNode.js
 *
 * @description :: TODO: You might write a short summary of how this model works and what it represents here.
 * @docs        :: http://sailsjs.org/#!documentation/models
 */
var defaultModel = _.merge(_.cloneDeep(require('../base/Model')), {
    tableName: "konga_kong_snapshots",
    attributes: {
        id: {
            type: 'number',
            unique: true,
            autoIncrement: true
        },
        name: {
            type: 'string',
            required: true,
            unique: true
        },
        kong_node_name: {
            type: 'string'
        },
        kong_node_url: {
            type: 'string'
        },
        kong_version: {
            type: 'string'
        },
        backup_version: {
            type: 'number',
            defaultsTo: 1
        },
        includes_sensitive_data: {
            type: 'boolean',
            defaultsTo: false
        },
        included_entities: {
            type: 'json'
        },
        unavailable_entities: {
            type: 'json'
        },
        excluded_entities: {
            type: 'json'
        },
        data: {
            type: 'json',
            required: true
        }
    },
    afterCreate: function (values, cb) {
        sails.log("Snapshot created!!!!!!!!!!!!!!!!!!!!!!!!!")
        sails.sockets.blast('events.snapshots', {
            verb : 'created',
            data : values
        });
        cb()
    }
});


var mongoModel = function () {
    var obj = _.cloneDeep(defaultModel)
    obj.attributes.id = {type: 'string', columnName: '_id'}
    return obj;
}

if(sails.config.models.datastore == 'postgres' && process.env.DB_PG_SCHEMA) {
  defaultModel.meta =  {
    schemaName: process.env.DB_PG_SCHEMA
  }
}


module.exports = sails.config.models.datastore == 'mongo' ? mongoModel() : defaultModel
