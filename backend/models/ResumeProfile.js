const mongoose = require("mongoose");

const ResumeProfileSchema = new mongoose.Schema(
    {
        degree: {
            type: String,
            default: ""
        },

        branch: {
            type: String,
            default: ""
        },

        specialization: {
            type: String,
            default: ""
        },

        currentSkills: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        experience: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        projects: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        education: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        certifications: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        strengths: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        skillsToLearn: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        careerMatches: {
            type: [mongoose.Schema.Types.Mixed],
            default: []
        },

        careerAdvice: {
            type: String,
            default: ""
        },

        targetCareer: {
            type: String,
            default: "Auto Recommend"
        },

        analyzedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "ResumeProfile",
    ResumeProfileSchema
);