import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQuery } from '@/pages/settings/redux/base-query.middleware.ts';

export const citsApiSlice = createApi({
	reducerPath: 'citsApi',
	baseQuery,
	tagTypes: ['CitsDepositHistory'],
	endpoints: (builder) => ({
		getCitsDepositInquiry: builder.query<any, void>({
			query: () => ({
				url: '/cits/deposit/inquiry',
				method: 'GET',
			}),
			providesTags: [{ type: 'CitsDepositHistory', id: 'INQUIRY' }],
		}),
		getCitsDepositHistory: builder.query<any, { page?: number; size?: number }>({
			query: ({ page = 0, size = 10 }) => ({
				url: '/cits/deposit/history',
				method: 'GET',
				params: { page, size },
			}),
			providesTags: (_result, _error, { page }) => [
				{ type: 'CitsDepositHistory', id: `PAGE_${page}` },
			],
		}),
		confirmCitsDeposit: builder.mutation<any, { amount: number }>({
			query: ({ amount }) => ({
				url: '/cits/deposit/confirm',
				method: 'POST',
				body: { amount },
			}),
			invalidatesTags: [{ type: 'CitsDepositHistory' }],
		}),
	}),
});

export const {
	useGetCitsDepositHistoryQuery,
	useGetCitsDepositInquiryQuery,
	useConfirmCitsDepositMutation,
} = citsApiSlice;
export default citsApiSlice;
