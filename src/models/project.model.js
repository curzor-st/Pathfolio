import mongoose from 'mongoose';

const URL_REGEX = /^https?:\/\/[^\s$.?#].[^\s]*$/i;

const projectSchema = new mongoose.Schema(
  {
    student: {
      type: String,
      required: [true, 'Student owner identifier is required'],
      index: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [2, 'Project title must be at least 2 characters long'],
      maxlength: [255, 'Project title cannot exceed 255 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [10, 'Project description must be at least 10 characters long'],
      maxlength: [5000, 'Project description cannot exceed 5000 characters'],
    },
    technologies: {
      type: [
        {
          type: String,
          trim: true,
          minlength: [1, 'Technology name cannot be empty'],
          maxlength: [100, 'Technology name cannot exceed 100 characters'],
        },
      ],
      default: [],
    },
    type: {
      type: String,
      trim: true,
      default: 'personal',
      maxlength: [100, 'Project type cannot exceed 100 characters'],
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
      validate: {
        validator: function (val) {
          if (!val || !this.startDate) return true;
          return new Date(val) >= new Date(this.startDate);
        },
        message: 'End date cannot be prior to start date',
      },
    },
    contribution: {
      type: String,
      trim: true,
      maxlength: [1000, 'Contribution summary cannot exceed 1000 characters'],
      default: null,
    },
    imageReferences: {
      type: [
        {
          type: String,
          trim: true,
          validate: {
            validator: function (v) {
              if (!v) return true;
              return URL_REGEX.test(v) || /^data:image\//i.test(v);
            },
            message: props => `"${props.value}" is not a valid image URL`,
          },
        },
      ],
      default: [],
    },
    repositoryUrl: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return URL_REGEX.test(v);
        },
        message: props => `"${props.value}" is not a valid repository URL`,
      },
    },
    demoUrl: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return URL_REGEX.test(v);
        },
        message: props => `"${props.value}" is not a valid demo URL`,
      },
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'archived'],
      default: 'completed',
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectSchema.index({ student: 1, isFeatured: -1, createdAt: -1 });

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
export default Project;
