import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function istDateOffset(daysAgo) {
  const now = new Date(Date.now() - daysAgo * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

async function main() {
  console.log("Seeding Vayu Drifters Team Portal database...");

  // 1. Department Tenure Fee Configs
  const feeConfigs = [
    {
      division: "Corporate",
      tenureFee: 4500,
      description: "Corporate, Management, Marketing & Sponsorship division tenure contribution.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — Corporate Division",
    },
    {
      division: "CV",
      tenureFee: 12000,
      description: "Combustion Vehicle (CV) fabrication, powertrain & testing tenure contribution.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — CV Division",
    },
    {
      division: "EV",
      tenureFee: 15000,
      description: "Electric Vehicle (EV) battery pack, motor controller & BMS tenure contribution.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — EV Division",
    },
  ];

  for (const cfg of feeConfigs) {
    await prisma.departmentFeeConfig.upsert({
      where: { division: cfg.division },
      update: cfg,
      create: cfg,
    });
  }

  // 2. Whitelisted Users (Strictly 2 access roles: ADMIN & MEMBER)
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const memberHash = await bcrypt.hash("Member@123", 10);

  const seedUsers = [
    // ADMINs (Faculty Coordinator, Captain, Vice-Captain, Team Manager)
    {
      name: "Dr. Pushpdant Jain",
      email: "faculty@vayudrifters.in",
      regNumber: "FAC-ME-101",
      passwordHash: adminHash,
      accessRole: "ADMIN",
      designation: "Faculty Coordinator",
      division: "CV",
      subTeam: "Faculty Advisor",
      phone: "+91 70533 77001",
    },
    {
      name: "Riya Verma",
      email: "captain@vayudrifters.in",
      regNumber: "23BME10042",
      passwordHash: adminHash,
      accessRole: "ADMIN",
      designation: "Captain",
      division: "CV",
      subTeam: "Mechanical Engineering",
      phone: "+91 98260 11223",
    },
    {
      name: "Pushpak Chanda",
      email: "vicecaptain@vayudrifters.in",
      regNumber: "23BME10087",
      passwordHash: adminHash,
      accessRole: "ADMIN",
      designation: "Vice-Captain",
      division: "EV",
      subTeam: "Vehicle Dynamics",
      phone: "+91 98260 44556",
    },
    {
      name: "Rishav Kumar",
      email: "manager@vayudrifters.in",
      regNumber: "23BME10115",
      passwordHash: adminHash,
      accessRole: "ADMIN",
      designation: "Team Manager",
      division: "Corporate",
      subTeam: "Management",
      phone: "+91 98260 77889",
    },
    // MEMBERs (Personal self-only data isolation)
    {
      name: "Aarav Sharma",
      email: "aarav@vayudrifters.in",
      regNumber: "24BME10214",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "CV",
      subTeam: "Powertrain",
      phone: "+91 97520 10001",
    },
    {
      name: "Ananya Verma",
      email: "ananya@vayudrifters.in",
      regNumber: "24BEE10089",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "EV",
      subTeam: "Electronics & DAE",
      phone: "+91 97520 10002",
    },
    {
      name: "Kabir Singh",
      email: "kabir@vayudrifters.in",
      regNumber: "24BCE10412",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "EV",
      subTeam: "Electronics & DAE",
      phone: "+91 97520 10003",
    },
    {
      name: "Neha Patel",
      email: "neha@vayudrifters.in",
      regNumber: "24BME10301",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "CV",
      subTeam: "Vehicle Dynamics",
      phone: "+91 97520 10004",
    },
    {
      name: "Rohan Nair",
      email: "rohan@vayudrifters.in",
      regNumber: "24BEE10144",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "EV",
      subTeam: "Mechanical Engineering",
      phone: "+91 97520 10005",
    },
    {
      name: "Sneha Joshi",
      email: "sneha@vayudrifters.in",
      regNumber: "24BBA10063",
      passwordHash: memberHash,
      accessRole: "MEMBER",
      designation: "Member",
      division: "Corporate",
      subTeam: "Marketing & Media",
      phone: "+91 97520 10006",
    },
  ];

  const userMap = {};
  for (const u of seedUsers) {
    const saved = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        regNumber: u.regNumber,
        accessRole: u.accessRole,
        designation: u.designation,
        division: u.division,
        subTeam: u.subTeam,
        isWhitelisted: true,
      },
      create: u,
    });
    userMap[u.email] = saved;
  }

  // 3. Seed last 13 historical days (excluding today so today showcases live defaults:
  // ADMIN -> Present by default, MEMBER -> Absent by default)
  // Pattern varies attendance frequency across members so ranking order is immediately visible!
  const managerId = userMap["manager@vayudrifters.in"].id;
  const presencePlan = {
    "faculty@vayudrifters.in": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], // 12/13
    "captain@vayudrifters.in": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], // 13/13
    "vicecaptain@vayudrifters.in": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], // 11/13
    "manager@vayudrifters.in": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], // 13/13
    "aarav@vayudrifters.in": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], // High regular (12)
    "ananya@vayudrifters.in": [1, 2, 3, 4, 5, 6, 8, 9, 11, 12], // Regular (10)
    "neha@vayudrifters.in": [1, 2, 4, 5, 7, 9, 11], // Medium (7)
    "rohan@vayudrifters.in": [2, 5, 8, 10, 13], // Moderate (5)
    "sneha@vayudrifters.in": [4, 9, 12], // Low (3)
    "kabir@vayudrifters.in": [11], // Lowest (1)
  };

  for (const [email, presentDaysAgo] of Object.entries(presencePlan)) {
    const user = userMap[email];
    const presentSet = new Set(presentDaysAgo);
    for (let d = 1; d <= 13; d++) {
      const dateStr = istDateOffset(d);
      await prisma.attendanceRecord.upsert({
        where: { userId_date: { userId: user.id, date: dateStr } },
        update: {
          present: presentSet.has(d),
          sessionType: d % 2 === 0 ? "WORKSHOP" : "MEETING",
          markedById: managerId,
        },
        create: {
          userId: user.id,
          date: dateStr,
          present: presentSet.has(d),
          sessionType: d % 2 === 0 ? "WORKSHOP" : "MEETING",
          markedById: managerId,
        },
      });
    }
  }

  // 4. Payments (Verified installments + Pending UTR submissions)
  const existingPayments = await prisma.paymentSubmission.count();
  if (existingPayments === 0) {
    const captainId = userMap["captain@vayudrifters.in"].id;
    await prisma.paymentSubmission.createMany({
      data: [
        {
          userId: userMap["aarav@vayudrifters.in"].id,
          amount: 5000,
          utrNumber: "UTR4190283711",
          status: "VERIFIED",
          notes: "Installment 1 — CV Fabrication Fund",
          verifiedById: captainId,
          verifiedAt: new Date(Date.now() - 10 * 86_400_000),
        },
        {
          userId: userMap["aarav@vayudrifters.in"].id,
          amount: 4000,
          utrNumber: "UTR4229018442",
          status: "VERIFIED",
          notes: "Installment 2 — Engine & Sprocket",
          verifiedById: captainId,
          verifiedAt: new Date(Date.now() - 3 * 86_400_000),
        },
        {
          userId: userMap["ananya@vayudrifters.in"].id,
          amount: 7500,
          utrNumber: "UTR5098123400",
          status: "VERIFIED",
          notes: "EV Battery Cell Advance",
          verifiedById: captainId,
          verifiedAt: new Date(Date.now() - 6 * 86_400_000),
        },
        {
          userId: userMap["ananya@vayudrifters.in"].id,
          amount: 3500,
          utrNumber: "UTR5190028477",
          status: "PENDING",
          notes: "Installment 2 awaiting bank check",
        },
        {
          userId: userMap["neha@vayudrifters.in"].id,
          amount: 6000,
          utrNumber: "UTR4811920041",
          status: "VERIFIED",
          notes: "Steering & Suspension Tier 1",
          verifiedById: captainId,
          verifiedAt: new Date(Date.now() - 5 * 86_400_000),
        },
        {
          userId: userMap["sneha@vayudrifters.in"].id,
          amount: 4500,
          utrNumber: "UTR4998123119",
          status: "VERIFIED",
          notes: "Full Corporate Tenure Settled",
          verifiedById: captainId,
          verifiedAt: new Date(Date.now() - 8 * 86_400_000),
        },
      ],
    });
  }

  // 5. Vehicles & Parts
  const cvKart = await prisma.vehicle.upsert({
    where: { code: "VD-CV-26" },
    update: {},
    create: {
      code: "VD-CV-26",
      name: "Vayu Drifter IKR CV 2026",
      division: "CV",
      season: "2025-26",
      status: "TESTING",
    },
  });

  const evKart = await prisma.vehicle.upsert({
    where: { code: "VD-EV-26" },
    update: {},
    create: {
      code: "VD-EV-26",
      name: "Vayu Drifter E-Kart 2026",
      division: "EV",
      season: "2025-26",
      status: "IN_BUILD",
    },
  });

  const existingParts = await prisma.vehiclePart.count();
  if (existingParts === 0) {
    await prisma.vehiclePart.createMany({
      data: [
        {
          vehicleId: cvKart.id,
          partName: "Honda GX200 Carburetor & Air Filter Assembly",
          category: "Powertrain",
          quantity: 1,
          cost: 6800,
          vendor: "Bhopal Karting Spares",
        },
        {
          vehicleId: cvKart.id,
          partName: "Laser-Cut Rear Brake Rotor Plate (SS304)",
          category: "Braking",
          quantity: 2,
          cost: 3400,
          vendor: "Indore Laser Fabrication",
        },
        {
          vehicleId: evKart.id,
          partName: "48V 100A Smart LiFePO4 BMS Unit",
          category: "Battery & Electronics",
          quantity: 1,
          cost: 9500,
          vendor: "Robu.in",
        },
        {
          vehicleId: evKart.id,
          partName: "6000W BLDC Motor Mounting Flange (Al 6061)",
          category: "Chassis & Drivetrain",
          quantity: 1,
          cost: 4200,
          vendor: "Mandideep CNC Works",
        },
      ],
    });
  }

  // 6. Outgoing Funding Tickets ("Samaan Lena")
  const existingTickets = await prisma.fundingTicket.count();
  if (existingTickets === 0) {
    await prisma.fundingTicket.createMany({
      data: [
        {
          title: "Rear Slick Kart Tyres (Set of 4)",
          whatNeeded: "MRF ZLO Soft Compound Karting Slicks",
          whyNeeded: "Current rear set worn down after skidpad endurance runs on VD-CV-26",
          division: "CV",
          amount: 14500,
          vehicleId: cvKart.id,
          status: "PENDING",
          requestedById: userMap["aarav@vayudrifters.in"].id,
        },
        {
          title: "Anderson SB175 HV Connectors",
          whatNeeded: "6x High-Current 175A HV Battery Quick Disconnects",
          whyNeeded: "Mandatory shutdown safety disconnect for EV technical inspection",
          division: "EV",
          amount: 3200,
          vehicleId: evKart.id,
          status: "APPROVED",
          requestedById: userMap["ananya@vayudrifters.in"].id,
          reviewedById: userMap["vicecaptain@vayudrifters.in"].id,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
