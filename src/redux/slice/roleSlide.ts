import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getErrorMessage } from '@/config/axios-customize';
import { ILoadError, loadError } from './load-error';
import { callFetchRole, callFetchRoleById } from '@/config/api';
import { IRole } from '@/types/backend';

const LOAD_ERROR = 'Không tải được danh sách vai trò';
const LOAD_ONE_ERROR = 'Không tải được thông tin vai trò';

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
    result: IRole[];
    isFetchSingle: boolean;
    singleRole: IRole
}
// First, create the thunk
export const fetchRole = createAsyncThunk(
    'resume/fetchRole',
    async ({ query }: { query: string }, { rejectWithValue }) => {
        const response = await callFetchRole(query);
        if (!response?.data) return rejectWithValue(getErrorMessage(response, LOAD_ERROR));
        return response;
    }
)

export const fetchRoleById = createAsyncThunk(
    'resume/fetchRoleById',
    async (id: string, { rejectWithValue }) => {
        const response = await callFetchRoleById(id);
        if (!response?.data) return rejectWithValue(getErrorMessage(response, LOAD_ONE_ERROR));
        return response;
    }
)


const initialState: IState = {
    isFetching: true,
    error: null,
    isFetchSingle: true,
    meta: {
        current: 1,
        pageSize: 10,
        pages: 0,
        total: 0
    },
    result: [],
    singleRole: {
        _id: "",
        name: "",
        description: "",
        isActive: false,
        permissions: []
    }
};


export const roleSlide = createSlice({
    name: 'role',
    initialState,
    // The `reducers` field lets us define reducers and generate associated actions
    reducers: {

        resetSingleRole: (state, action) => {
            state.singleRole = {
                _id: "",
                name: "",
                description: "",
                isActive: false,
                permissions: []
            }
        },

    },
    extraReducers: (builder) => {
        // Add reducers for additional action types here, and handle loading state as needed
        builder.addCase(fetchRole.pending, (state, action) => {
            state.isFetching = true;
            state.error = null;
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchRole.rejected, (state, action) => {
            state.isFetching = false;
            state.error = loadError(action, LOAD_ERROR);
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchRole.fulfilled, (state, action) => {
            state.isFetching = false;
            if (action.payload && action.payload.data) {
                state.meta = action.payload.data.meta;
                state.result = action.payload.data.result;
            }
            // Add user to the state array

            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchRoleById.pending, (state, action) => {
            state.isFetchSingle = true;
            state.error = null;
            state.singleRole = {
                _id: "",
                name: "",
                description: "",
                isActive: false,
                permissions: []
            }
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchRoleById.rejected, (state, action) => {
            state.isFetchSingle = false;
            state.error = loadError(action, LOAD_ONE_ERROR);
            state.singleRole = {
                _id: "",
                name: "",
                description: "",
                isActive: false,
                permissions: []
            }
            // Add user to the state array
            // state.courseOrder = action.payload;
        })

        builder.addCase(fetchRoleById.fulfilled, (state, action) => {
            state.isFetchSingle = false;
            if (action.payload && action.payload.data) {
                state.singleRole = action.payload.data;
            }
        })
    },

});

export const {
    resetSingleRole
} = roleSlide.actions;

export default roleSlide.reducer;
