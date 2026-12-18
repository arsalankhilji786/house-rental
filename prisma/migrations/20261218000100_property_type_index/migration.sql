-- CreateIndex
CREATE INDEX "properties_availability_status_property_type_created_at_idx" ON "properties"("availability_status", "property_type", "created_at");
