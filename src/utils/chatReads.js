import { createAction } from "@reduxjs/toolkit";

// the messages from this user were marked as read
export const chatRead = createAction("chat/read");

// Requests and reads are numbered in one sequence, so that an answer to a request
// made before a chat was marked read cannot bring its badge back
let sequence = 0;
const readAt = new Map(); // userId -> number

export const nextSequence = () => ++sequence;
export const noteRead = (userId) => readAt.set(userId, nextSequence());
export const readSince = (userId, number) => (readAt.get(userId) || 0) > number;
