'use strict';

var _ = require('lodash');
var Scheduler = require("../services/SnapshotsScheduler");

var defaultModel = _.merge(_.cloneDeep(require('../base/Model')), {
    tableName: "konga_kong_snapshot_schedules",
    attributes: {
        id: {
            type: 'number',
            unique: true,
            autoIncrement: true
        },
        // name: {
        //     type: 'string',
        //     required: true,
        //     unique: true
        // },
        connection: {
            model: 'kongnode'
        },
        active : {
            type : 'boolean',
            defaultsTo : true
        },
        include_sensitive_data: {
            type: 'boolean',
            defaultsTo: false
        },
        cron : {
            type : 'string',
            required : true
        },

        lastRunAt : {
            type : 'ref',
            columnType: 'datetime',
            defaultsTo : null
        }
    },

    beforeUpdate: function (values, cb) {
        sails.log("SnapshotSchedule:beforeUpdate", values);


        cb();
    },

    afterUpdate: function (values, cb) {
        sails.log("SnapshotSchedule:afterUpdate", values);

        // Replace the task so cron and sensitive-data setting changes take effect.
        Scheduler.remove(values);
        if(values.active) {
            Scheduler.add(values);
        }


        cb();
    },


    afterCreate: function (values, cb) {
        sails.log("SnapshotSchedule:afterCreate", values);


        if(values.active) {
            // Start cron job
            try {
                Scheduler.add(values);
            } catch (err) {
                sails.log.error("SnapshotSchedule:afterCreate: Failed to start schedule", err);
            }
        }

        cb();
    },

    afterDestroy: function (items, cb) {
        sails.log("SnapshotSchedule:afterDestroy", items);

        [].concat(items || []).forEach(function (item) {
            Scheduler.remove(item);
        })

        cb();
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
