import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getErrorMessage } from '@/config/axios-customize';
import { ILoadError, loadError } from './load-error';
import { callFetchCompany } from '@/config/api';
import { ICompany } from '@/types/backend';

const LOAD_ERROR = 'Không tải được danh sách công ty';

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
    result: ICompany[]
}
// First, create the thunk
export const fetchCompany = createAsyncThunk(
    'company/fetchCompany',
    async ({ query }: { query: string }, { rejectWithValue }) => {
        const response = await callFetchCompany(query);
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


export const companySlide = createSlice({
    name: 'company',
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
        builder.addCase(fetchCompany.pending, (state, action) => {
            state.isFetching = true;
            state.error = null;
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchCompany.rejected, (state, action) => {
            state.isFetching = false;
            state.error = loadError(action, LOAD_ERROR);
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchCompany.fulfilled, (state, action) => {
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
} = companySlide.actions;

export default companySlide.reducer;
