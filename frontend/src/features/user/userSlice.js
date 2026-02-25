import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// const API_URL = "http://localhost:5000/api/users";

// 🔹 Fetch Users
export const fetchUsers = createAsyncThunk(
  "users/fetchUsers",
  async (page = 1) => {
    const res = await axios.get(
      `${import.meta.env.VITE_API_URL}?page=${page}&limit=10`,
    );
    return res.data;
  },
);

// 🔹 Upload CSV
export const uploadCSV = createAsyncThunk(
  "users/uploadCSV",
  async (file, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/bulk-upload`,
        formData,
        {
          responseType: "blob",
        },
      );

      const contentType = response.headers["content-type"];

      // If backend sends CSV -> download error file
      if (contentType.includes("text/csv")) {
        const blob = new Blob([response.data], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "error_report.csv";
        a.click();
        return {
          message: "Upload completed with errors. Error file downloaded.",
        };
      }

      return { message: "Users uploaded successfully!" };
    } catch (error) {
      return rejectWithValue("Upload failed");
    }
  },
);

const userSlice = createSlice({
  name: "user",
  initialState: {
    users: [],
    totalPages: 1,
    currentPage: 1,
    loading: false,
    snackbar: {
      open: false,
      message: "",
      severity: "success",
    },
  },
  reducers: {
    closeSnackbar: (state) => {
      state.snackbar.open = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Users
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.users;
        state.totalPages = action.payload.totalPages;
        state.currentPage = action.payload.currentPage;
      })

      // Upload CSV
      .addCase(uploadCSV.fulfilled, (state, action) => {
        state.snackbar = {
          open: true,
          message: action.payload.message,
          severity: "success",
        };
      })
      .addCase(uploadCSV.rejected, (state) => {
        state.snackbar = {
          open: true,
          message: "Upload failed",
          severity: "error",
        };
      });
  },
});

export const { closeSnackbar } = userSlice.actions;
export default userSlice.reducer;
