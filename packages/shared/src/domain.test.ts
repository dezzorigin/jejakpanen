import { describe, expect, it } from "vitest";
import {
  DEFAULT_STAGES,
  deriveBatchStatus,
  generateBatchCode,
  registerFarmerSchema,
} from "./domain";

describe("deriveBatchStatus state machine", () => {
  it("returns berjalan when newly started with default stages", () => {
    const result = deriveBatchStatus(DEFAULT_STAGES);
    expect(result.status).toBe("berjalan");
    expect(result.reason).toContain("Petik");
  });

  it("returns berjalan when petik is done and olah_jemur is in progress", () => {
    const result = deriveBatchStatus([
      { stageType: "petik", status: "selesai" },
      { stageType: "olah_jemur", status: "berjalan" },
      { stageType: "kemas", status: "belum" },
    ]);
    expect(result.status).toBe("berjalan");
    expect(result.reason).toContain("Olah & Jemur");
  });

  it("returns gagal immediately when any stage fails, preserving reason", () => {
    const result = deriveBatchStatus(
      [
        { stageType: "petik", status: "selesai" },
        {
          stageType: "olah_jemur",
          status: "gagal",
          notes: "Hujan berkepanjangan, biji berjamur",
        },
        { stageType: "kemas", status: "belum" },
      ],
      { moisturePct: 18, defectPct: 12 }
    );
    expect(result.status).toBe("gagal");
    expect(result.reason).toBe("Hujan berkepanjangan, biji berjamur");
  });

  it("returns selesai when all core stages succeed and quality is within standard", () => {
    const result = deriveBatchStatus(
      [
        { stageType: "petik", status: "selesai" },
        { stageType: "olah_jemur", status: "selesai" },
        { stageType: "kemas", status: "selesai" },
      ],
      { moisturePct: 11.5, defectPct: 2.0 }
    );
    expect(result.status).toBe("selesai");
  });

  it("returns kualitas_rendah when moisture exceeds 12.5% or defect exceeds 5%", () => {
    const result = deriveBatchStatus(
      [
        { stageType: "petik", status: "selesai" },
        { stageType: "olah_jemur", status: "selesai" },
        { stageType: "kemas", status: "selesai" },
      ],
      { moisturePct: 14.0, defectPct: 8.0 }
    );
    expect(result.status).toBe("kualitas_rendah");
    expect(result.reason).toContain("14%");
    expect(result.reason).toContain("8%");
  });

  it("allows selesai when farmer did not measure moisture/defect (honest null)", () => {
    const result = deriveBatchStatus(
      [
        { stageType: "petik", status: "selesai" },
        { stageType: "olah_jemur", status: "selesai" },
        { stageType: "kemas", status: "selesai" },
      ],
      { moisturePct: null, defectPct: null }
    );
    expect(result.status).toBe("selesai");
  });
});

describe("batch code & schema helpers", () => {
  it("formats batch code cleanly", () => {
    expect(generateBatchCode("2026-12-03", 4)).toBe("JP-BM-20261203-004");
  });

  it("applies Bener Meriah defaults for effortless demo registration", () => {
    const parsed = registerFarmerSchema.parse({
      name: "Riski",
      phone: "081234567890",
      password: "kopi",
    });
    expect(parsed.regency).toBe("Bener Meriah, Aceh");
    expect(parsed.altitudeMdpl).toBe(1400);
  });
});
