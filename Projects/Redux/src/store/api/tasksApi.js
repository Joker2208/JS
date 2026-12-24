import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const tasksApi = createApi({
    reducerPath: "taskApi",
    baseQuery: fetchBaseQuery({ baseUrl: "https://jsonplaceholder.typicode.com" }),
    endpoints: (builder) => ({
        getTasks: builder.query({ query: (limit = 8) => `/todos?_limit=${limit}` }),
    }),
});
export const { useGetTasksQuery } = tasksApi;
export default tasksApi;