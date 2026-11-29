import mongoose, { Schema, type Model, type HydratedDocument } from "mongoose";
import type { Budget, City, HouseStyle, LayoutData, PlotInput, ProjectDTO } from "@/types";

export const MAX_PROJECTS_PER_USER = 50;

export interface IProject {
  userId: string; // Clerk user id
  name: string;
  city: City;
  budget: Budget;
  plot: PlotInput;
  totalCost?: number | null;
  layout?: LayoutData | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProjectMethods {
  /** Plain object for the browser (layout only when asked: it is large). */
  toClient(includeLayout?: boolean): ProjectDTO;
}

export type ProjectDoc = HydratedDocument<IProject, IProjectMethods>;

export interface ProjectModelType extends Model<IProject, object, IProjectMethods> {
  findByUser(userId: string): Promise<ProjectDoc[]>;
  findOwned(userId: string, id: string): Promise<ProjectDoc | null>;
  createForUser(userId: string, data: Partial<IProject>): Promise<ProjectDoc>;
}

const STYLES: HouseStyle[] = ["modern", "traditional", "minimalist", "luxury"];

// Limits mirror the FastAPI PlotInputRequest, so bad data is rejected before it is stored.
const plotSchema = new Schema<PlotInput>(
  {
    plot_area: { type: Number, required: true, min: [500, "Plot area must be at least 500 sqft"], max: [20000, "Plot area must be at most 20,000 sqft"] },
    num_floors: { type: Number, required: true, min: 1, max: 4 },
    bedrooms: { type: Number, required: true, min: 1, max: 10 },
    kitchen: { type: Number, required: true, min: 1, max: 2 },
    bathrooms: { type: Number, required: true, min: 1, max: 8 },
    drawing_room: { type: Boolean, default: true },
    dining_room: { type: Boolean, default: true },
    garage: { type: Boolean, default: false },
    basement: { type: Boolean, default: false },
    gallery: { type: Boolean, default: false },
    open_area: { type: Boolean, default: true },
    servant_quarter: { type: Boolean, default: false },
    store_room: { type: Boolean, default: false },
    house_style: { type: String, enum: STYLES, default: "modern" },
  },
  { _id: false },
);

const projectSchema = new Schema<IProject, ProjectModelType, IProjectMethods>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80, default: "My House Plan" },
    city: { type: String, enum: ["lahore", "karachi", "islamabad"], default: "lahore" },
    budget: { type: String, enum: ["economy", "standard", "premium"], default: "standard" },
    plot: { type: plotSchema, required: true },
    totalCost: { type: Number, default: null },
    layout: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

projectSchema.index({ userId: 1, createdAt: -1 });

// ---- Virtuals ---------------------------------------------------------------
// Same formula as the backend: plot x 70% coverage x floors.
projectSchema.virtual("builtArea").get(function (this: IProject) {
  return this.plot.plot_area * 0.7 * this.plot.num_floors;
});

// ---- Instance methods -------------------------------------------------------
projectSchema.methods.toClient = function (this: ProjectDoc, includeLayout = false): ProjectDTO {
  return {
    id: this._id.toString(),
    name: this.name,
    city: this.city,
    budget: this.budget,
    plot: this.plot,
    totalCost: this.totalCost ?? null,
    hasLayout: !!this.layout,
    ...(includeLayout ? { layout: this.layout ?? null } : {}),
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  };
};

// ---- Static methods ---------------------------------------------------------
projectSchema.statics.findByUser = function (this: ProjectModelType, userId: string) {
  return this.find({ userId }).select("-layout").sort({ createdAt: -1 }).limit(MAX_PROJECTS_PER_USER);
};

/** Ownership check built into the query: users can never touch someone else's project. */
projectSchema.statics.findOwned = function (this: ProjectModelType, userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) return Promise.resolve(null);
  return this.findOne({ _id: id, userId });
};

projectSchema.statics.createForUser = async function (this: ProjectModelType, userId: string, data: Partial<IProject>) {
  const count = await this.countDocuments({ userId });
  if (count >= MAX_PROJECTS_PER_USER) {
    throw new Error(`You can save up to ${MAX_PROJECTS_PER_USER} projects. Delete an old one first.`);
  }
  return this.create({ ...data, userId });
};

export const Project: ProjectModelType =
  (mongoose.models.Project as unknown as ProjectModelType | undefined) ??
  mongoose.model<IProject, ProjectModelType>("Project", projectSchema);
