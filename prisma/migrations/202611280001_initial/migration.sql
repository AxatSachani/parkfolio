-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "DomainStatus" AS ENUM ('DRAFT', 'LIVE', 'NEEDS_SETUP');

-- CreateEnum
CREATE TYPE "DeploymentStatus" AS ENUM ('QUEUED', 'BUILDING', 'LIVE', 'FAILED');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('NEW', 'REPLIED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "Domain" (
    "id" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "status" "DomainStatus" NOT NULL DEFAULT 'NEEDS_SETUP',
    "theme" TEXT NOT NULL DEFAULT 'luxe',
    "askingPrice" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "category" TEXT NOT NULL DEFAULT '',
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "schemaMarkup" JSONB,
    "siteKey" TEXT NOT NULL,
    "pagesProject" TEXT NOT NULL,
    "pagesUrl" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Domain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DomainRevision" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "note" TEXT NOT NULL DEFAULT 'Content update',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DomainRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deployment" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "status" "DeploymentStatus" NOT NULL DEFAULT 'QUEUED',
    "revision" INTEGER NOT NULL,
    "pagesUrl" TEXT,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "Deployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "buyerName" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyMetric" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'Unknown',
    "source" TEXT NOT NULL DEFAULT 'Direct',
    "device" TEXT NOT NULL DEFAULT 'Unknown',
    "pagePath" TEXT NOT NULL DEFAULT '/',
    "pageViews" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DailyMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyVisitor" (
    "id" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "visitorHash" TEXT NOT NULL,

    CONSTRAINT "DailyVisitor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Domain_hostname_key" ON "Domain"("hostname");

-- CreateIndex
CREATE UNIQUE INDEX "Domain_siteKey_key" ON "Domain"("siteKey");

-- CreateIndex
CREATE UNIQUE INDEX "Domain_pagesProject_key" ON "Domain"("pagesProject");

-- CreateIndex
CREATE INDEX "Domain_status_updatedAt_idx" ON "Domain"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "DomainRevision_domainId_createdAt_idx" ON "DomainRevision"("domainId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DomainRevision_domainId_version_key" ON "DomainRevision"("domainId", "version");

-- CreateIndex
CREATE INDEX "Deployment_domainId_startedAt_idx" ON "Deployment"("domainId", "startedAt");

-- CreateIndex
CREATE INDEX "Inquiry_domainId_status_createdAt_idx" ON "Inquiry"("domainId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DailyMetric_domainId_day_idx" ON "DailyMetric"("domainId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DailyMetric_domainId_day_country_source_device_pagePath_key" ON "DailyMetric"("domainId", "day", "country", "source", "device", "pagePath");

-- CreateIndex
CREATE INDEX "DailyVisitor_domainId_day_idx" ON "DailyVisitor"("domainId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DailyVisitor_domainId_day_visitorHash_key" ON "DailyVisitor"("domainId", "day", "visitorHash");

-- AddForeignKey
ALTER TABLE "DomainRevision" ADD CONSTRAINT "DomainRevision_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deployment" ADD CONSTRAINT "Deployment_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyMetric" ADD CONSTRAINT "DailyMetric_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyVisitor" ADD CONSTRAINT "DailyVisitor_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

