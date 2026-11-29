import mongoose, { Schema, type Model, type HydratedDocument } from "mongoose";
import type { City } from "@/types";

export const MAX_CHATS_PER_USER = 100;
export const MAX_MESSAGES_PER_CHAT = 400;

export interface IChatMessage {
  role: "user" | "assistant";
  content: string;
  stopped?: boolean; // the user pressed Stop while this answer was streaming
  createdAt: Date;
}

export interface IChat {
  userId: string; // Clerk user id
  title: string;
  city: City;
  messageCount: number;
  messages: IChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatSummaryDTO {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: string;
}

export interface ChatDTO {
  id: string;
  title: string;
  messages: { role: "user" | "assistant"; content: string; stopped?: boolean }[];
}

export interface IChatMethods {
  toSummary(): ChatSummaryDTO;
  toClient(): ChatDTO;
  /** Last `n` messages in the shape the FastAPI backend expects. */
  historyForModel(n?: number): { role: "user" | "assistant"; content: string }[];
  /** True when the last stored message is this exact user text (a "Try again" resend). */
  endsWithUser(text: string): boolean;
  addMessage(role: "user" | "assistant", content: string, stopped?: boolean): void;
}

export type ChatDoc = HydratedDocument<IChat, IChatMethods>;

export interface ChatModelType extends Model<IChat, object, IChatMethods> {
  findByUser(userId: string): Promise<ChatDoc[]>;
  findOwned(userId: string, id: string): Promise<ChatDoc | null>;
  startFor(userId: string, firstMessage: string, city: City): Promise<ChatDoc>;
}

const messageSchema = new Schema<IChatMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    stopped: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const chatSchema = new Schema<IChat, ChatModelType, IChatMethods>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80, default: "New chat" },
    city: { type: String, enum: ["lahore", "karachi", "islamabad"], default: "lahore" },
    messageCount: { type: Number, default: 0 },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true },
);

chatSchema.index({ userId: 1, updatedAt: -1 });

// ---- Instance methods -------------------------------------------------------
chatSchema.methods.toSummary = function (this: ChatDoc): ChatSummaryDTO {
  return { id: this._id.toString(), title: this.title, messageCount: this.messageCount, updatedAt: this.updatedAt.toISOString() };
};

chatSchema.methods.toClient = function (this: ChatDoc): ChatDTO {
  return {
    id: this._id.toString(),
    title: this.title,
    messages: this.messages.map((m) => ({ role: m.role, content: m.content, ...(m.stopped ? { stopped: true } : {}) })),
  };
};

chatSchema.methods.historyForModel = function (this: ChatDoc, n = 10) {
  return this.messages
    .filter((m) => m.content.trim())
    .slice(-n)
    .map((m) => ({ role: m.role, content: m.content }));
};

chatSchema.methods.endsWithUser = function (this: ChatDoc, text: string) {
  const last = this.messages[this.messages.length - 1];
  return !!last && last.role === "user" && last.content === text;
};

chatSchema.methods.addMessage = function (this: ChatDoc, role: "user" | "assistant", content: string, stopped = false) {
  if (this.messages.length >= MAX_MESSAGES_PER_CHAT) throw new Error("This chat is full. Please start a new chat.");
  this.messages.push({ role, content, stopped, createdAt: new Date() });
  this.messageCount = this.messages.length;
};

// ---- Static methods ---------------------------------------------------------
chatSchema.statics.findByUser = function (this: ChatModelType, userId: string) {
  return this.find({ userId }).select("title messageCount updatedAt").sort({ updatedAt: -1 }).limit(MAX_CHATS_PER_USER);
};

/** Ownership is part of the query: a user can never open someone else's chat. */
chatSchema.statics.findOwned = function (this: ChatModelType, userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) return Promise.resolve(null);
  return this.findOne({ _id: id, userId });
};

/** Creates a chat titled from its first message; drops the oldest one when the user is at the limit. */
chatSchema.statics.startFor = async function (this: ChatModelType, userId: string, firstMessage: string, city: City) {
  const count = await this.countDocuments({ userId });
  if (count >= MAX_CHATS_PER_USER) {
    const oldest = await this.findOne({ userId }).sort({ updatedAt: 1 }).select("_id");
    if (oldest) await this.deleteOne({ _id: oldest._id });
  }
  const clean = firstMessage.replace(/\s+/g, " ").trim();
  const title = clean.length > 48 ? `${clean.slice(0, 47)}…` : clean;
  return this.create({ userId, city, title: title || "New chat", messages: [], messageCount: 0 });
};

export const Chat: ChatModelType =
  (mongoose.models.Chat as unknown as ChatModelType | undefined) ?? mongoose.model<IChat, ChatModelType>("Chat", chatSchema);