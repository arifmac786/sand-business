import { createSlice } from "@reduxjs/toolkit";

const appSlice = createSlice({
  name: "app",
  initialState: {
    businessId: localStorage.getItem("selectedBusinessId") || "",
    businessRole: localStorage.getItem("selectedBusinessRole") || "",
    theme: localStorage.getItem("theme") || "light"
  },
  reducers: {
    selectBusiness(state, action) {
      state.businessId = action.payload;
      localStorage.setItem("selectedBusinessId", action.payload);
      state.businessRole = "";
      localStorage.removeItem("selectedBusinessRole");
    },
    setBusinessRole(state, action) {
      state.businessRole = action.payload || "";
      if (action.payload) {
        localStorage.setItem("selectedBusinessRole", action.payload);
      } else {
        localStorage.removeItem("selectedBusinessRole");
      }
    },
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
      localStorage.setItem("theme", state.theme);
    }
  }
});

export const { selectBusiness, setBusinessRole, toggleTheme } = appSlice.actions;
export default appSlice.reducer;
