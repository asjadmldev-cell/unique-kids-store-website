-- SQL-only invariants supplement Prisma relations and application validation.
-- Monetary subtotals below exclude tax; tax is an explicit additive snapshot.

ALTER TABLE "User" ADD CONSTRAINT user_email_normalized CHECK (email = lower(btrim(email)));
ALTER TABLE "Address" ADD CONSTRAINT address_india_pin CHECK (country = 'IN' AND pincode ~ '^[1-9][0-9]{5}$');
ALTER TABLE "ServiceablePincode" ADD CONSTRAINT serviceable_pin CHECK (pincode ~ '^[1-9][0-9]{5}$');
ALTER TABLE "Product" ADD CONSTRAINT product_age_range CHECK (
  ("ageMinMonths" IS NULL OR "ageMinMonths" >= 0) AND
  ("ageMaxMonths" IS NULL OR "ageMaxMonths" >= 0) AND
  ("ageMinMonths" IS NULL OR "ageMaxMonths" IS NULL OR "ageMinMonths" <= "ageMaxMonths")
);
ALTER TABLE "ProductVariant" ADD CONSTRAINT variant_prices CHECK (
  (mrp IS NULL OR mrp >= 0) AND ("sellingPrice" IS NULL OR "sellingPrice" >= 0) AND
  (mrp IS NULL OR "sellingPrice" IS NULL OR "sellingPrice" <= mrp) AND
  (NOT active OR (mrp IS NOT NULL AND "sellingPrice" IS NOT NULL))
);
ALTER TABLE "ProductVariant" ADD CONSTRAINT variant_sku_nonempty CHECK (length(btrim(sku)) > 0 AND sku = btrim(sku));
ALTER TABLE "ProductVariant" ADD CONSTRAINT variant_weight CHECK ("weightGrams" IS NULL OR "weightGrams" > 0);
ALTER TABLE "ProductVariant" ADD CONSTRAINT variant_currency CHECK (currency = 'INR');
ALTER TABLE "TaxRate" ADD CONSTRAINT tax_rate_range CHECK (rate >= 0 AND rate <= 100 AND ("endsAt" IS NULL OR "endsAt" > "startsAt"));
ALTER TABLE "Inventory" ADD CONSTRAINT inventory_balances CHECK ("onHand" >= 0 AND reserved >= 0 AND reserved <= "onHand" AND "lowStockThreshold" >= 0 AND version >= 0);
ALTER TABLE "InventoryMovement" ADD CONSTRAINT movement_nonzero CHECK ("onHandDelta" <> 0 OR "reservedDelta" <> 0);
ALTER TABLE "InventoryReservation" ADD CONSTRAINT reservation_quantity CHECK (quantity > 0);
ALTER TABLE "Cart" ADD CONSTRAINT cart_owner CHECK (num_nonnulls("customerId", "guestTokenHash") = 1);
ALTER TABLE "CartItem" ADD CONSTRAINT cart_quantity CHECK (quantity > 0);
ALTER TABLE "Order" ADD CONSTRAINT order_totals CHECK (
  subtotal >= 0 AND discount >= 0 AND discount <= subtotal AND tax >= 0 AND shipping >= 0 AND
  total = subtotal - discount + tax + shipping AND currency = 'INR'
);
ALTER TABLE "OrderItem" ADD CONSTRAINT order_item_totals CHECK (
  quantity > 0 AND "unitPrice" >= 0 AND subtotal = "unitPrice" * quantity AND
  discount >= 0 AND discount <= subtotal AND tax >= 0 AND "taxRate" >= 0 AND "taxRate" <= 100 AND
  total = subtotal - discount + tax
);
ALTER TABLE "Payment" ADD CONSTRAINT payment_amounts CHECK (
  amount >= 0 AND "capturedAmount" >= 0 AND "capturedAmount" <= amount AND currency = 'INR'
);
ALTER TABLE "Refund" ADD CONSTRAINT refund_amount CHECK (amount > 0);
ALTER TABLE "RefundItem" ADD CONSTRAINT refund_item_amount CHECK (quantity > 0 AND amount > 0);
ALTER TABLE "ReturnItem" ADD CONSTRAINT return_quantity CHECK (quantity > 0);
ALTER TABLE "ShipmentItem" ADD CONSTRAINT shipment_quantity CHECK (quantity > 0);
ALTER TABLE "ShippingMethod" ADD CONSTRAINT shipping_charges CHECK (charge >= 0 AND ("freeAbove" IS NULL OR "freeAbove" >= 0));
ALTER TABLE "Coupon" ADD CONSTRAINT coupon_rules CHECK (
  code = upper(btrim(code)) AND length(code) > 0 AND value > 0 AND
  (type <> 'PERCENTAGE' OR value <= 100) AND "minimumOrder" >= 0 AND
  ("maximumDiscount" IS NULL OR "maximumDiscount" > 0) AND
  ("usageLimit" IS NULL OR "usageLimit" > 0) AND ("perCustomerLimit" IS NULL OR "perCustomerLimit" > 0) AND
  "expiresAt" > "startsAt"
);
ALTER TABLE "CouponUsage" ADD CONSTRAINT coupon_usage_amount CHECK (amount >= 0);
ALTER TABLE "Promotion" ADD CONSTRAINT promotion_rules CHECK (value > 0 AND (type <> 'PERCENTAGE' OR value <= 100) AND "endsAt" > "startsAt");
ALTER TABLE "Review" ADD CONSTRAINT review_rating CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE "Banner" ADD CONSTRAINT banner_schedule CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "endsAt" > "startsAt");
ALTER TABLE "Banner" ADD CONSTRAINT banner_cta_pair CHECK (num_nonnulls("ctaText", "ctaDestination") IN (0, 2));
ALTER TABLE "HomepageSection" ADD CONSTRAINT section_schedule CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "endsAt" > "startsAt");
ALTER TABLE "HomepageSectionItem" ADD CONSTRAINT section_item_target CHECK (num_nonnulls("productId", "categoryId", "brandId", "bannerId") = 1);
ALTER TABLE "RateLimitBucket" ADD CONSTRAINT rate_limit_count CHECK (count >= 0);
ALTER TABLE "ImportRow" ADD CONSTRAINT import_row_number CHECK ("rowNumber" > 0);
ALTER TABLE "OutboxEvent" ADD CONSTRAINT outbox_attempts CHECK (attempts >= 0);
ALTER TABLE "BackgroundJob" ADD CONSTRAINT job_attempts CHECK (attempts >= 0);
ALTER TABLE "WebhookEvent" ADD CONSTRAINT webhook_attempts CHECK (attempts >= 0);

CREATE UNIQUE INDEX variant_one_default ON "ProductVariant" ("productId") WHERE "isDefault" AND "deletedAt" IS NULL;
CREATE UNIQUE INDEX customer_one_default_address ON "Address" ("customerId") WHERE "isDefault";
CREATE UNIQUE INDEX customer_one_active_cart ON "Cart" ("customerId") WHERE status = 'ACTIVE' AND "customerId" IS NOT NULL;
CREATE UNIQUE INDEX coupon_one_order_use ON "CouponUsage" ("couponId", "orderId") WHERE "orderId" IS NOT NULL;
CREATE INDEX product_search ON "Product" USING gin (to_tsvector('simple', title));

-- A movement is the stock-writing API: inserting it atomically adjusts the balance.
-- PostgreSQL row locking serializes concurrent changes to the same inventory record.
CREATE FUNCTION apply_inventory_movement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "Inventory"
  SET "onHand" = "onHand" + NEW."onHandDelta",
      reserved = reserved + NEW."reservedDelta",
      version = version + 1,
      "updatedAt" = CURRENT_TIMESTAMP
  WHERE id = NEW."inventoryId";
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown inventory' USING ERRCODE = '23503'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER apply_inventory_movement AFTER INSERT ON "InventoryMovement"
FOR EACH ROW EXECUTE FUNCTION apply_inventory_movement();

-- Reject any silent overwrite at transaction commit, including a nonzero opening
-- balance without a corresponding movement. Threshold/verification edits remain allowed.
CREATE FUNCTION reconcile_inventory_balance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  current_balance "Inventory"%ROWTYPE;
  on_hand_sum bigint;
  reserved_sum bigint;
BEGIN
  SELECT * INTO current_balance FROM "Inventory" WHERE id = NEW.id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT COALESCE(sum("onHandDelta"), 0), COALESCE(sum("reservedDelta"), 0)
    INTO on_hand_sum, reserved_sum FROM "InventoryMovement" WHERE "inventoryId" = NEW.id;
  IF current_balance."onHand" <> on_hand_sum OR current_balance.reserved <> reserved_sum THEN
    RAISE EXCEPTION 'Inventory balance must match its movement ledger' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER inventory_ledger_consistency
AFTER INSERT OR UPDATE ON "Inventory" DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION reconcile_inventory_balance();

CREATE FUNCTION reject_history_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Historical records are immutable; create a compensating record' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER inventory_movement_immutable BEFORE UPDATE OR DELETE ON "InventoryMovement" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER order_item_immutable BEFORE UPDATE OR DELETE ON "OrderItem" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER order_event_immutable BEFORE UPDATE OR DELETE ON "OrderEvent" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER payment_event_immutable BEFORE UPDATE OR DELETE ON "PaymentEvent" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER audit_log_immutable BEFORE UPDATE OR DELETE ON "AuditLog" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER content_revision_immutable BEFORE UPDATE OR DELETE ON "ContentRevision" FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

CREATE FUNCTION preserve_order_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF ROW(NEW."contactSnapshot", NEW."shippingAddressSnapshot", NEW."billingAddressSnapshot", NEW.currency, NEW.subtotal, NEW.discount, NEW.tax, NEW.shipping, NEW.total, NEW.number, NEW."customerId", NEW."checkoutId", NEW."idempotencyKey")
    IS DISTINCT FROM
    ROW(OLD."contactSnapshot", OLD."shippingAddressSnapshot", OLD."billingAddressSnapshot", OLD.currency, OLD.subtotal, OLD.discount, OLD.tax, OLD.shipping, OLD.total, OLD.number, OLD."customerId", OLD."checkoutId", OLD."idempotencyKey") THEN
    RAISE EXCEPTION 'Order snapshots are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER order_snapshot_immutable BEFORE UPDATE ON "Order" FOR EACH ROW EXECUTE FUNCTION preserve_order_snapshot();

CREATE FUNCTION preserve_invoice_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF ROW(NEW.number, NEW.snapshot, NEW."orderId", NEW."issuedAt") IS DISTINCT FROM ROW(OLD.number, OLD.snapshot, OLD."orderId", OLD."issuedAt") THEN
    RAISE EXCEPTION 'Invoice snapshots are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER invoice_snapshot_immutable BEFORE UPDATE ON "Invoice" FOR EACH ROW EXECUTE FUNCTION preserve_invoice_snapshot();

-- Services must serialize tree edits with this same transaction lock before reads.
CREATE FUNCTION reject_category_cycle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(84271101);
  IF NEW."parentId" IS NOT NULL AND EXISTS (
    WITH RECURSIVE ancestors AS (
      SELECT id, "parentId" FROM "Category" WHERE id = NEW."parentId"
      UNION
      SELECT c.id, c."parentId" FROM "Category" c JOIN ancestors a ON c.id = a."parentId"
    ) SELECT 1 FROM ancestors WHERE id = NEW.id
  ) THEN RAISE EXCEPTION 'Category hierarchy cannot contain cycles' USING ERRCODE = '23514'; END IF;
  IF NEW."parentId" = NEW.id THEN RAISE EXCEPTION 'Category cannot parent itself' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER category_no_cycles BEFORE INSERT OR UPDATE OF "parentId" ON "Category" FOR EACH ROW EXECUTE FUNCTION reject_category_cycle();

CREATE FUNCTION validate_product_links() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'ProductImage' THEN
    IF NEW."variantId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ProductVariant" WHERE id = NEW."variantId" AND "productId" = NEW."productId") THEN
      RAISE EXCEPTION 'Image variant must belong to the same product' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF NOT EXISTS (
      SELECT 1 FROM "OptionValue" ov JOIN "ProductOption" po ON po.id = ov."optionId"
      JOIN "ProductVariant" pv ON pv."productId" = po."productId"
      WHERE ov.id = NEW."valueId" AND po.id = NEW."optionId" AND pv.id = NEW."variantId"
    ) THEN RAISE EXCEPTION 'Variant option must belong to the same product and option' USING ERRCODE = '23514'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER image_product_consistency BEFORE INSERT OR UPDATE ON "ProductImage" FOR EACH ROW EXECUTE FUNCTION validate_product_links();
CREATE TRIGGER variant_option_consistency BEFORE INSERT OR UPDATE ON "VariantOptionValue" FOR EACH ROW EXECUTE FUNCTION validate_product_links();
