import { configureStore } from "@reduxjs/toolkit";
import { api } from "../lib/api.js";
import appReducer from "./appSlice.js";

export const store = configureStore({
  reducer: {
    app: appReducer,
    [api.reducerPath]: api.reducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware)
});
