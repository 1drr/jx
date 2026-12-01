import { describe, expect, it } from "vitest";
import { createOrderSchema } from "@/lib/validation/schemas";

describe("createOrderSchema", () => {
  const valid = {
    variantId: "v-runner-blk-40",
    quantity: 1,
    customerName: "Rahim Uddin",
    customerPhone: "01712345678",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    paymentMethod: "cod",
  };

  it("accepts a valid Cash on Delivery order", () => {
    expect(createOrderSchema.parse(valid)).toMatchObject({
      paymentMethod: "cod",
    });
  });

  it("accepts bKash with sender number and transaction id", () => {
    expect(
      createOrderSchema.parse({
        ...valid,
        paymentMethod: "bkash",
        senderNumber: "01712345678",
        transactionId: "TRX9F2K1",
      }),
    ).toBeTruthy();
  });

  it("rejects an invalid Bangladeshi mobile number", () => {
    expect(() =>
      createOrderSchema.parse({ ...valid, customerPhone: "2123456789" }),
    ).toThrow();
  });

  it("rejects unknown payment methods (adapter-ready enum)", () => {
    expect(() =>
      createOrderSchema.parse({ ...valid, paymentMethod: "stripe" }),
    ).toThrow();
  });

  it("rejects quantity above 10", () => {
    expect(() => createOrderSchema.parse({ ...valid, quantity: 11 })).toThrow();
  });
});
