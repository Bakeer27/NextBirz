import { connectToDatabase } from "@/shared/lib/db/mongoose";
import { UserModel } from "@/shared/lib/db/models/user.model";

/**
 * Mongoose-backed service for Billing.
 */
export class BillingService {
  async list() {
    await connectToDatabase();
    return UserModel.find().lean();
  }

  async findById(id: string) {
    await connectToDatabase();
    return UserModel.findById(id).lean();
  }
}

export const billingService = new BillingService();
