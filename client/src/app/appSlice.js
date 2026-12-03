import { createSlice } from "@reduxjs/toolkit";

const appSlice = createSlice({
  name: "app",
  initialState: {
    businessId: localStorage.getItem("selectedBusinessId") || "",
    theme: localStorage.getItem("theme") || "light"
  },
  reducers: {
    selectBusiness(state, action) {
      state.businessId = action.payload;
      localStorage.setItem("selectedBusinessId", action.payload);
    },
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
      localStorage.setItem("theme", state.theme);
    }
  }
});

export const { selectBusiness, toggleTheme } = appSlice.actions;
export default appSlice.reducer;
