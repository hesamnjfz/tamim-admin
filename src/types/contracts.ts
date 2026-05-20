export type ContractStatus = "ACTIVE" | "SUSPENDED" | "COMPLETED";

export type ContractRow = {
  id: string;
  contractNumber: string;
  title: string;
  description?: string | null;
  amount: string | number;
  status: ContractStatus | string;
  startDate: string;
  endDate?: string | null;
  userId?: string;
  user: { id?: string; name: string; mobile?: string };
};
