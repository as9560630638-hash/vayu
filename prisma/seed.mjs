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

function makeVitEmail(firstName, regNumber) {
  const slug = firstName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${slug}.${regNumber.trim().toLowerCase()}@vitbhopal.ac.in`;
}

async function main() {
  console.log("Seeding Vayu Drifters Team Portal database from TEAM_VAYU_DRIFTERS.md...");

  // Remove stale demo/non-MD accounts and old transactional sample rows safely
  await prisma.starredMember.deleteMany({});
  await prisma.taskAssignment.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.paymentSubmission.deleteMany({});
  await prisma.attendanceRecord.deleteMany({});
  await prisma.fundingTicket.deleteMany({});
  await prisma.vehiclePart.deleteMany({});
  await prisma.vehicle.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Department Tenure Fee Configs (strictly matching TEAM_VAYU_DRIFTERS.md)
  const feeConfigs = [
    {
      division: "Corporate",
      tenureFee: 3000,
      description: "Corporate Team (PR, web, media, design & sponsors) — ₹3,000 per season.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — Corporate Division (₹3,000)",
    },
    {
      division: "CV",
      tenureFee: 15000,
      description: "Combustion Vehicle (CV) Technical Team — ₹15,000 per season.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — CV Division (₹15,000)",
    },
    {
      division: "EV",
      tenureFee: 15000,
      description: "Electric Vehicle (EV) Technical Team — ₹15,000 per season.",
      upiId: "vayudrifters@sbi",
      qrLabel: "Vayu Drifters — EV Division (₹15,000)",
    },
  ];

  for (const cfg of feeConfigs) {
    await prisma.departmentFeeConfig.upsert({
      where: { division: cfg.division },
      update: cfg,
      create: cfg,
    });
  }

  // 2. Real Verified Roster (Faculty Advisor + 56 Students = 57 total records)
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const memberHash = await bcrypt.hash("Member@123", 10);

  const leadershipAndAdvisory = [
    {
      name: "Dr. Pushpdant Jain",
      email: "pushpdant.jain@vitbhopal.ac.in",
      regNumber: "FAC-SMEC-01",
      accessRole: "ADMIN",
      designation: "Faculty Advisor",
      division: "CV",
      subTeam: "Faculty Oversight",
      phone: "+91 9437786562",
    },
    {
      name: "Riya Verma",
      email: "riya.23bas10108@vitbhopal.ac.in",
      regNumber: "23BAS10108",
      accessRole: "ADMIN",
      designation: "Senior Advisor (Ex-Captain)",
      division: "CV",
      subTeam: "Senior Advisory",
      phone: null,
    },
  ];

  const cvMembers = [
    { regNumber: "25BAS10100", name: "Akshaj Chaudhary", email: "akshaj.25bas10100@vitbhopal.ac.in", phone: "+91 9811503523", accessRole: "ADMIN", designation: "Captain (CV) & HOD Corporate", subTeam: "Corporate" },
    { regNumber: "25BME10007", name: "Bhangle Yugandhar Deepak", email: "bhangale.25bme10007@vitbhopal.ac.in", phone: null, accessRole: "ADMIN", designation: "Vice Captain (CV) & HOD Manufacturing", subTeam: "Manufacturing" },
    { regNumber: "25BCY10274", name: "Anushka Mudgal", email: "anushka.25bcy10274@vitbhopal.ac.in", phone: null, accessRole: "ADMIN", designation: "General Manager (CV) & HOD Brakes", subTeam: "Brakes" },
    { regNumber: "25BAS10070", name: "Abdur Rahman Usmani", email: "abdur.25bas10070@vitbhopal.ac.in", phone: null, accessRole: "ADMIN", designation: "HOD, CAD & CAE", subTeam: "CAD & CAE" },
    { regNumber: "25BCE10509", name: "Ritvik Mahajan", subTeam: "CV Engineering" },
    { regNumber: "25BAS10057", name: "Ishaan Singh", subTeam: "CV Engineering" },
    { regNumber: "25BAI11428", name: "Aditya Aggarwal", subTeam: "CV Engineering" },
    { regNumber: "25BCE11273", name: "Abhishek Kumar Singh", subTeam: "CV Engineering" },
    { regNumber: "25MIB10030", name: "Shivam Kumar Jha", subTeam: "CV Engineering" },
    { regNumber: "26BCE10706", name: "Astik Mishra", subTeam: "CV Engineering" },
    { regNumber: "26BAI10654", name: "Mridul Pandit", subTeam: "CV Engineering" },
    { regNumber: "26BAI10707", name: "Pushkar Rungta", subTeam: "CV Engineering" },
    { regNumber: "26BCE11007", name: "Tejash Anuraag", subTeam: "CV Engineering" },
    { regNumber: "26BAI10309", name: "Sai Subham Das", subTeam: "CV Engineering" },
    { regNumber: "26BCY10019", name: "Daksh Jain", subTeam: "CV Engineering" },
    { regNumber: "26BCE11696", name: "Strot Jain", subTeam: "CV Engineering" },
    { regNumber: "26BAI10942", name: "Anushree Singh Parmar", subTeam: "CV Engineering" },
    { regNumber: "26BCE11632", name: "Devansh Singh", subTeam: "CV Engineering" },
    { regNumber: "26BCE11576", name: "Sumaiya Hasan", subTeam: "CV Engineering" },
    { regNumber: "26BAI10273", name: "Aditya Singh", subTeam: "CV Engineering" },
    { regNumber: "26BOE10034", name: "Shreya Bhatt", subTeam: "CV Engineering" },
    { regNumber: "25BCY10186", name: "Urvi Pandey", subTeam: "CV Engineering" },
  ];

  const evMembers = [
    { regNumber: "25BAS10041", name: "Manas Raturi", email: "manas.25bas10041@vitbhopal.ac.in", phone: "+91 9315597772", accessRole: "ADMIN", designation: "Captain (EV), SPOC & HOD Vehicle Dynamics", subTeam: "Vehicle Dynamics" },
    { regNumber: "25BEC10048", name: "Abhinav Pratap Singh", email: "abhinav.25bec10048@vitbhopal.ac.in", phone: null, accessRole: "ADMIN", designation: "Vice Captain (EV) & HOD Powertrain", subTeam: "Powertrain" },
    { regNumber: "25BEC10085", name: "Khanak Lohana", email: "khanak.25bec10085@vitbhopal.ac.in", phone: null, accessRole: "ADMIN", designation: "General Manager (EV)", subTeam: "EV Management" },
    { regNumber: "25BAI10832", name: "Vinayak Singh", subTeam: "EV Engineering" },
    { regNumber: "25BAS10052", name: "Rudra Mishra", subTeam: "EV Engineering" },
    { regNumber: "25BEC10061", name: "Aarna Sai Shukla", subTeam: "EV Engineering" },
    { regNumber: "25BEC10099", name: "Rehnuma Rashid", subTeam: "EV Engineering" },
    { regNumber: "25BAC10008", name: "Sayali Rajesh Khachane", subTeam: "EV Engineering" },
    { regNumber: "26BAS10058", name: "Arunjana Singh", subTeam: "EV Engineering" },
    { regNumber: "26BCY10055", name: "Kovvuri Sri Surya Vignesh Reddy", subTeam: "EV Engineering" },
    { regNumber: "26BCE11391", name: "Harsh Singh", subTeam: "EV Engineering" },
    { regNumber: "26BAI10580", name: "Aaryaan Verma", subTeam: "EV Engineering" },
    { regNumber: "26BCE10467", name: "Bhanu Pratap", subTeam: "EV Engineering" },
    { regNumber: "26BHI10048", name: "Arunima Dutta", subTeam: "EV Engineering" },
    { regNumber: "26BCE10708", name: "Chirag Gautam", subTeam: "EV Engineering" },
    { regNumber: "26BEC10044", name: "Adhiraj Sharma", subTeam: "EV Engineering" },
    { regNumber: "26BCE10858", name: "Akshat Sharma", subTeam: "EV Engineering" },
    { regNumber: "26BAS10091", name: "Evika Singh", subTeam: "EV Engineering" },
    { regNumber: "26BCE11438", name: "Annvay Jain", subTeam: "EV Engineering" },
    { regNumber: "25BCY10139", name: "Prisha Gabbad", subTeam: "EV Engineering" },
    { regNumber: "25BAS10058", name: "N Nishchay Reddy", email: "nishchay.25bas10058@vitbhopal.ac.in", subTeam: "EV Engineering" },
  ];

  const corporateMembers = [
    { regNumber: "25BAI11523", name: "Ankit Sharma", subTeam: "Software / Web Development" },
    { regNumber: "25BHI10019", name: "Deeksha Kaushal", subTeam: "Software / Web Development" },
    { regNumber: "25BCE10543", name: "Aarav Ahlawat", subTeam: "Social Media Management" },
    { regNumber: "26BCE10607", name: "Ayush Shukla", subTeam: "Photographer" },
    { regNumber: "26BCE11622", name: "Ekansh Gupta", subTeam: "Photographer" },
    { regNumber: "25BEC10104", name: "Tanmay", subTeam: "Videographer" },
    { regNumber: "26BCE11053", name: "Debarghya Chakraborty", subTeam: "Videographer" },
    { regNumber: "25MIM10245", name: "Sarthak Gupta", subTeam: "Sponsors & Vendor Contacts" },
    { regNumber: "25BOE10114", name: "Shubham Singh", subTeam: "Sponsors & Vendor Contacts" },
    { regNumber: "26BCE10821", name: "Shivani", subTeam: "Video Editor" },
    { regNumber: "25BOE10106", name: "Aditi Sharma", subTeam: "Graphic Designer" },
    { regNumber: "25BAI10224", name: "Dhairya Garg", subTeam: "Graphic Designer" },
  ];

  const normalizeRow = (row, division) => {
    const firstToken = row.name.split(/\s+/)[0];
    const accessRole = row.accessRole || "MEMBER";
    return {
      name: row.name,
      email: row.email || makeVitEmail(firstToken, row.regNumber),
      regNumber: row.regNumber,
      passwordHash: accessRole === "ADMIN" ? adminHash : memberHash,
      accessRole,
      designation: row.designation || (division === "Corporate" ? row.subTeam : "Member"),
      division,
      subTeam: row.subTeam,
      tenure: "2026-27",
      contractStatus: "ACTIVE",
      phone: row.phone ?? null,
      isWhitelisted: true,
    };
  };

  const seedUsers = [
    ...leadershipAndAdvisory.map((u) => ({
      ...u,
      passwordHash: adminHash,
      tenure: "2026-27",
      contractStatus: "ACTIVE",
      isWhitelisted: true,
    })),
    ...cvMembers.map((m) => normalizeRow(m, "CV")),
    ...evMembers.map((m) => normalizeRow(m, "EV")),
    ...corporateMembers.map((m) => normalizeRow(m, "Corporate")),
  ];

  const userMap = {};
  for (const u of seedUsers) {
    const saved = await prisma.user.create({ data: u });
    userMap[u.email] = saved;
  }

  // 3. Seed realistic 13-day attendance logs across roster
  const markerId = userMap["manas.25bas10041@vitbhopal.ac.in"].id;
  for (let i = 0; i < seedUsers.length; i++) {
    const u = userMap[seedUsers[i].email];
    const streakMod = u.accessRole === "ADMIN" ? 11 : 7 + (i % 6);
    for (let d = 1; d <= 13; d++) {
      const dateStr = istDateOffset(d);
      await prisma.attendanceRecord.create({
        data: {
          userId: u.id,
          date: dateStr,
          present: ((d + i) % 13) < streakMod,
          sessionType: d % 2 === 0 ? "WORKSHOP" : "MEETING",
          markedById: markerId,
        },
      });
    }
  }

  // 4. Verified Vehicles & Parts from Cost PPT.pdf baseline
  const cvKart = await prisma.vehicle.create({
    data: {
      code: "IKR26-CV02",
      name: "Rudra #02 — CV Go-Kart",
      division: "CV",
      season: "2026-27",
      status: "TESTING",
    },
  });

  const evKart = await prisma.vehicle.create({
    data: {
      code: "VD-EV-27",
      name: "Vayu EV 2027 Prototype",
      division: "EV",
      season: "2026-27",
      status: "IN_BUILD",
    },
  });

  await prisma.vehiclePart.createMany({
    data: [
      {
        vehicleId: cvKart.id,
        partName: "Hero Xtreme 160 cc (163.2 cc) Air-Cooled Engine",
        category: "Powertrain",
        quantity: 1,
        cost: 28000,
        vendor: "Hero MotoCorp / OEM Sourcing",
      },
      {
        vehicleId: cvKart.id,
        partName: "Single Rear 180 mm Hydraulic Disc + 2-Piston Caliper",
        category: "Braking",
        quantity: 1,
        cost: 6500,
        vendor: "Bhopal Karting Hardware",
      },
      {
        vehicleId: cvKart.id,
        partName: "20×40×1.5 mm Mild Steel Rectangular Tubing (10 m)",
        category: "Chassis & Frame",
        quantity: 1,
        cost: 8000,
        vendor: "Bhopal Steel Suppliers",
      },
      {
        vehicleId: cvKart.id,
        partName: "5\" Aluminum Go-Kart Rims & Dry Slick Tire Set",
        category: "Wheels & Tires",
        quantity: 4,
        cost: 16000,
        vendor: "Commercial Motorsport OEM",
      },
    ],
  });

  // 5. Verified Sample Payments reflecting ₹15,000 Tech / ₹3,000 Corporate seasonal fund
  const akshajId = userMap["akshaj.25bas10100@vitbhopal.ac.in"].id;
  await prisma.paymentSubmission.createMany({
    data: [
      {
        userId: userMap["ritvik.25bce10509@vitbhopal.ac.in"].id,
        amount: 15000,
        utrNumber: "UTR6029184710",
        status: "VERIFIED",
        notes: "CV Seasonal Team Fund (₹15,000)",
        verifiedById: akshajId,
        verifiedAt: new Date(Date.now() - 8 * 86_400_000),
      },
      {
        userId: userMap["vinayak.25bai10832@vitbhopal.ac.in"].id,
        amount: 7500,
        utrNumber: "UTR6031902211",
        status: "VERIFIED",
        notes: "EV Seasonal Team Fund — Installment 1",
        verifiedById: akshajId,
        verifiedAt: new Date(Date.now() - 5 * 86_400_000),
      },
      {
        userId: userMap["vinayak.25bai10832@vitbhopal.ac.in"].id,
        amount: 7500,
        utrNumber: "UTR6099123404",
        status: "PENDING",
        notes: "EV Seasonal Team Fund — Installment 2 awaiting check",
      },
      {
        userId: userMap["ankit.25bai11523@vitbhopal.ac.in"].id,
        amount: 3000,
        utrNumber: "UTR6044819200",
        status: "VERIFIED",
        notes: "Corporate Team Fund (₹3,000)",
        verifiedById: akshajId,
        verifiedAt: new Date(Date.now() - 7 * 86_400_000),
      },
    ],
  });

  // 6. Funding Tickets aligned with Edgeline 2027 & IKR 2027 builds
  await prisma.fundingTicket.createMany({
    data: [
      {
        title: "5/8\" Tie-Rods & 4× Heim Rod-End Joints",
        whatNeeded: "CV steering linkage replacement spares prior to Edgeline 2027 (Pune)",
        whyNeeded: "Refreshing worn linkages post IKR 2026 dynamic events on Rudra #02",
        division: "CV",
        amount: 4200,
        vehicleId: cvKart.id,
        status: "PENDING",
        requestedById: userMap["ritvik.25bce10509@vitbhopal.ac.in"].id,
      },
      {
        title: "EV Scratch Chassis Mild Steel Tubing & 3D-Printed Jigs",
        whatNeeded: "Tube stock + PLA/PETG filament for MIG assembly fixture jigs",
        whyNeeded: "Kickstarting distinct EV frame fabrication for IKR 2027",
        division: "EV",
        amount: 11800,
        vehicleId: evKart.id,
        status: "APPROVED",
        requestedById: userMap["abhinav.25bec10048@vitbhopal.ac.in"].id,
        reviewedById: markerId,
      },
    ],
  });

  console.log(`Seed completed: ${seedUsers.length} verified records (Faculty Advisor + 56 students).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
