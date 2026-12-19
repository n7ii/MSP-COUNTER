import { useMemo, useState } from 'react';
import PageWrapper from '@/components/layouts/PageWrapper/PageWrapper.tsx';
import Container from '@/components/layouts/Container/Container.tsx';
import Card, { CardBody, CardHeader, CardHeaderChild, CardTitle } from '@/components/ui/Card.tsx';
import Badge from '@/components/ui/Badge.tsx';
import Subheader, { SubheaderLeft } from '@/components/layouts/Subheader/Subheader.tsx';
import TableTemplate, { TableCardFooterTemplate } from '@/templates/common/TableParts.template.tsx';
import Loading from '@/components/ui/spinner/fullPageSpinner.tsx';
import ModalProvider from '@/components/ui/modal/modalProvider.tsx';
import FieldWrap from '@/components/form/FieldWrap.tsx';
import Label from '@/components/form/Label.tsx';
import Input from '@/components/form/Input.tsx';
import {
	useConfirmCitsDepositMutation,
	useGetCitsDepositHistoryQuery,
	useGetCitsDepositInquiryQuery,
} from '@/pages/topup/redux/queries/citsApiSlice.ts';
import {
	createColumnHelper,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	SortingState,
	useReactTable,
} from '@tanstack/react-table';
import { Button } from '@heroui/react';
import { LuWallet } from 'react-icons/lu';
import toast from 'react-hot-toast';

const formatAmount = (value: any) => {
	const num = Number(value);
	return Number.isFinite(num) ? num.toLocaleString() : '-';
};

const formatAmountInput = (value: string) => {
	const digits = value.replace(/[^\d]/g, '');
	if (!digits) return '';
	return Number(digits).toLocaleString('en-US');
};

const parseAmountInput = (value: string) => {
	const digits = String(value).replace(/[^\d]/g, '');
	return digits ? Number(digits) : 0;
};

const VolteyMasterPage = () => {
	const [sorting, setSorting] = useState<SortingState>([]);
	const [globalFilter, setGlobalFilter] = useState('');
	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(10);
	const [isTopupOpen, setIsTopupOpen] = useState(false);
	const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
	const [amount, setAmount] = useState('');

	const {
		data: inquiryData,
		isLoading: isInquiryLoading,
		isFetching: isInquiryFetching,
	} = useGetCitsDepositInquiryQuery();

	const { data, isLoading, isFetching } = useGetCitsDepositHistoryQuery({
		page: pageIndex,
		size: pageSize,
	});

	const [confirmCitsDeposit, { isLoading: isConfirming }] = useConfirmCitsDepositMutation();

	const inquiryAccounts = useMemo(() => {
		if (inquiryData?.header?.status !== '01') return [];
		return Array.isArray(inquiryData?.body) ? inquiryData.body : [];
	}, [inquiryData]);

	const rows = useMemo(() => {
		if (data?.header?.status !== '01') return [];
		return Array.isArray(data?.body?.content) ? data.body.content : [];
	}, [data]);

	const totalElements = data?.body?.totalElements || 0;
	const totalPages = data?.body?.totalPages || 1;
	const numberOfElements = data?.body?.numberOfElements || rows.length;

	const openTopupDialog = (account: any) => {
		setSelectedAccount(account);
		setAmount('');
		setIsTopupOpen(true);
	};

	const closeTopupDialog = () => {
		setIsTopupOpen(false);
		setSelectedAccount(null);
		setAmount('');
	};

	const handleConfirmTopup = async () => {
		const parsedAmount = parseAmountInput(amount);
		if (!parsedAmount || parsedAmount <= 0) {
			toast.error('ກະລຸນາປ້ອນຈຳນວນເງິນ');
			return;
		}

		try {
			const res = await confirmCitsDeposit({ amount: parsedAmount }).unwrap();
			if (res?.header?.status === '01') {
				toast.success(res?.header?.message || 'Topup success');
				closeTopupDialog();
				setPageIndex(0);
			} else {
				toast.error(res?.header?.message || 'Topup failed');
			}
		} catch (error: any) {
			toast.error(error?.data?.header?.message || error?.data?.message || 'Topup failed');
		}
	};

	const columnHelper = createColumnHelper<any>();
	const columns = [
		columnHelper.display({
			id: 'no',
			header: 'NO',
			cell: (info) => pageIndex * pageSize + info.row.index + 1,
		}),
		columnHelper.accessor('datetime', {
			header: 'Date Time',
			cell: (info) => info.getValue() || '-',
		}),
		columnHelper.accessor('reference', {
			header: 'Reference',
			cell: (info) => info.getValue() || '-',
		}),
		columnHelper.accessor('acctNo', {
			header: 'Account No',
			cell: (info) => info.getValue() || '-',
		}),
		columnHelper.accessor('amount', {
			header: 'Amount',
			cell: (info) => formatAmount(info.getValue()),
		}),
		columnHelper.accessor('bfBalance', {
			header: 'Before',
			cell: (info) => formatAmount(info.getValue()),
		}),
		columnHelper.accessor('atBalance', {
			header: 'After',
			cell: (info) => formatAmount(info.getValue()),
		}),
		columnHelper.accessor('username', {
			header: 'Username',
			cell: (info) => info.getValue() || '-',
		}),
		columnHelper.accessor('status', {
			header: 'Status',
			cell: (info) => {
				const status = String(info.getValue() || '');
				const isSuccess = status === 'SUCCESS';
				return (
					<Badge
						variant='outline'
						color={isSuccess ? 'emerald' : 'red'}
						className='border-transparent'>
						{status || '-'}
					</Badge>
				);
			},
		}),
		columnHelper.accessor('resultCode', {
			header: 'Result Code',
			cell: (info) => info.getValue() || '-',
		}),
		columnHelper.accessor('message', {
			header: 'Message',
			cell: (info) => (
				<div className='max-w-md whitespace-pre-wrap break-words'>{info.getValue() || '-'}</div>
			),
		}),
		columnHelper.accessor('remark', {
			header: 'Remark',
			cell: (info) => (
				<div className='max-w-sm whitespace-pre-wrap break-words'>{info.getValue() || '-'}</div>
			),
		}),
	];

	const table = useReactTable({
		data: rows,
		columns,
		state: {
			sorting,
			globalFilter,
			pagination: { pageIndex, pageSize },
		},
		onSortingChange: setSorting,
		enableGlobalFilter: true,
		onGlobalFilterChange: setGlobalFilter,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		manualPagination: true,
		pageCount: totalPages,
	});

	return (
		<>
			{(isLoading || isFetching || isInquiryLoading || isInquiryFetching || isConfirming) && (
				<Loading />
			)}

			<ModalProvider
				isOpen={isTopupOpen}
				onOpenChange={closeTopupDialog}
				title='Topup'
				size='2xl'
				scrollBehavior='inside'>
				<div className='space-y-5 py-2'>
					<div className='rounded-md border bg-zinc-50 px-4 py-3 text-sm'>
						<p className='font-medium text-zinc-800'>
							{selectedAccount?.acctName || selectedAccount?.descr || '-'}
						</p>
						<p className='text-zinc-500'>{selectedAccount?.acctNo || '-'}</p>
						<p className='mt-2 text-zinc-700'>
							Balance:{' '}
							<span className='font-semibold'>
								{formatAmount(selectedAccount?.balance)} {selectedAccount?.ccy || 'LAK'}
							</span>
						</p>
					</div>

					<div>
						<Label htmlFor='topupAmount'>Amount</Label>
						<FieldWrap>
							<Input
								id='topupAmount'
								name='topupAmount'
								type='text'
								inputMode='numeric'
								placeholder='1,000'
								value={amount}
								onChange={(e) => setAmount(formatAmountInput(e.target.value))}
							/>
						</FieldWrap>
					</div>

					<div className='flex justify-end gap-2 pt-2'>
						<Button variant='flat' radius='sm' onPress={closeTopupDialog} isDisabled={isConfirming}>
							Cancel
						</Button>
						<Button
							color='primary'
							radius='sm'
							onPress={handleConfirmTopup}
							isLoading={isConfirming}>
							Submit
						</Button>
					</div>
				</div>
			</ModalProvider>

			<PageWrapper name='Voltey Master'>
				<Subheader>
					<SubheaderLeft>
						<p className='text-lg font-semibold text-zinc-700'>Voltey Master</p>
					</SubheaderLeft>
				</Subheader>
				<Container className='flex flex-col gap-6'>
					{inquiryAccounts.length > 0 && (
						<div className='mb-2 flex w-full flex-col gap-6'>
							{inquiryAccounts.map((account: any) => (
								<Card key={account.id ?? account.acctNo} className='w-full bg-white'>
									<CardBody className='p-6'>
										<div className='flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between'>
											<div className='flex items-start gap-3'>
												<div className='flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white'>
													<LuWallet size={20} />
												</div>
												<div>
													<div className='mb-1 flex items-center gap-2'>
														<p className='text-sm font-semibold text-zinc-800'>
															{account.acctName || account.descr || '-'}
														</p>
														<Badge
															variant='outline'
															color={account.status === '1' ? 'emerald' : 'red'}
															className='border-transparent'>
															{account.status === '1'
																? 'Active'
																: account.status || '-'}
														</Badge>
													</div>
													<p className='text-xs text-zinc-500'>
														{account.acctNo || '-'}
													</p>
													<p className='mt-3 text-3xl font-bold text-zinc-800'>
														{formatAmount(account.balance)}{' '}
														<span className='text-base font-semibold text-zinc-600'>
															{account.ccy || 'LAK'}
														</span>
													</p>
												</div>
											</div>

											<div className='flex w-full flex-col gap-4 lg:max-w-4xl lg:flex-row lg:items-center lg:justify-between'>
												<div className='grid w-full grid-cols-2 gap-4 text-xs text-zinc-700 md:grid-cols-4'>
													<div>
														<p className='text-zinc-500'>Type</p>
														<p className='font-medium'>
															{account.acctType || '-'} / {account.avtType || '-'}
														</p>
													</div>
													<div>
														<p className='text-zinc-500'>Wallet</p>
														<p className='font-medium'>{account.walletType || '-'}</p>
													</div>
													<div>
														<p className='text-zinc-500'>Bank Acct Type</p>
														<p className='font-medium'>{account.bankAcctType || '-'}</p>
													</div>
													<div>
														<p className='text-zinc-500'>Txn Type</p>
														<p className='font-medium'>{account.txnType || '-'}</p>
													</div>
												</div>

												<div className='flex justify-end lg:min-w-[140px]'>
													<Button
														color='primary'
														radius='sm'
														className='font-medium'
														onPress={() => openTopupDialog(account)}>
														Topup
													</Button>
												</div>
											</div>
										</div>
									</CardBody>
								</Card>
							))}
						</div>
					)}

					<Card className='h-full'>
						<CardHeader>
							<CardHeaderChild>
								<CardTitle>CITS Deposit History</CardTitle>
								<Badge
									variant='outline'
									className='border-transparent px-4'
									rounded='rounded-full'>
									{totalElements} items
								</Badge>
							</CardHeaderChild>
						</CardHeader>
						<CardBody className='overflow-auto'>
							<TableTemplate
								className='table-fixed max-md:min-w-[60rem]'
								table={table}
							/>
						</CardBody>
						<TableCardFooterTemplate
							table={table}
							onPageChange={(newPage) => setPageIndex(newPage)}
							onPageSizeChange={(newSize) => {
								setPageSize(newSize);
								setPageIndex(0);
							}}>
							<div className='pagination-info'>
								<span>{`Showing ${numberOfElements} items out of ${totalElements} total items`}</span>
							</div>
						</TableCardFooterTemplate>
					</Card>
				</Container>
			</PageWrapper>
		</>
	);
};

export default VolteyMasterPage;
