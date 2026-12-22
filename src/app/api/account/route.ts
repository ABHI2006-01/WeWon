import { deleteCurrentAccountResponse } from "@/lib/account";

export async function DELETE() {
  return deleteCurrentAccountResponse();
}
