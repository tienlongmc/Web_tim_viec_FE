import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getErrorMessage } from '@/config/axios-customize';
import { ILoadError, loadError } from './load-error';
import { callFetchResume } from '@/config/api';
import { IResume } from '@/types/backend';

const LOAD_ERROR = 'Không tải được danh sách hồ sơ ứng tuyển';

interface IState {
    isFetching: boolean;
    /** Lỗi của lần tải gần nhất (null = không lỗi): màn quản trị hiện thông báo */
    error: ILoadError | null;
    meta: {
        current: number;
        pageSize: number;
        pages: number;
        total: number;
    },
    result: IResume[]
}
// First, create the thunk
export const fetchResume = createAsyncThunk(
    'resume/fetchResume',
    async ({ query }: { query: string }, { rejectWithValue }) => {
        const response = await callFetchResume(query);
        if (!response?.data) return rejectWithValue(getErrorMessage(response, LOAD_ERROR));
        return response;
    }
)


const initialState: IState = {
    isFetching: true,
    error: null,
    meta: {
        current: 1,
        pageSize: 10,
        pages: 0,
        total: 0
    },
    result: []
};


export const resumeSlide = createSlice({
    name: 'resume',
    initialState,
    // The `reducers` field lets us define reducers and generate associated actions
    reducers: {
        // Use the PayloadAction type to declare the contents of `action.payload`
        setActiveMenu: (state, action) => {
            // state.activeMenu = action.payload;
        },


    },
    extraReducers: (builder) => {
        // Add reducers for additional action types here, and handle loading state as needed
        builder.addCase(fetchResume.pending, (state, action) => {
            state.isFetching = true;
            state.error = null;
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchResume.rejected, (state, action) => {
            state.isFetching = false;
            state.error = loadError(action, LOAD_ERROR);
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchResume.fulfilled, (state, action) => {
            state.isFetching = false;
            if (action.payload && action.payload.data) {
                state.meta = action.payload.data.meta;
                state.result = action.payload.data.result;
            }
            // Add user to the state array

            // state.courseOrder = action.payload;
        })
    },

});

export const {
    setActiveMenu,
} = resumeSlide.actions;

export default resumeSlide.reducer;
