import { deleteCurrentAccountResponse } from "@/lib/account";

export async function POST() {
  return deleteCurrentAccountResponse();
}
