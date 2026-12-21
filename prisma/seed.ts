import {
  PrismaClient,
  Role,
  Gender,
  AttendanceStatus,
  ExamStatus,
  FeeStatus,
  PaymentMethod,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function calculateGrade(percentage: number): string {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B+";
  if (percentage >= 60) return "B";
  if (percentage >= 50) return "C";
  if (percentage >= 40) return "D";
  return "F";
}

function dateOnly(offsetDays = 0): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d;
}

function fixedDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

async function main() {
  console.log("Seeding EduManage database...");

  // Clear existing data in dependency order for idempotent re-seeding
  await prisma.feePayment.deleteMany();
  await prisma.fee.deleteMany();
  await prisma.examResult.deleteMany();
  await prisma.examSubject.deleteMany();
  await prisma.examination.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.classSubject.deleteMany();
  await prisma.student.deleteMany();
  await prisma.class.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const teacherHash = await bcrypt.hash("Teacher@123", 10);
  const studentHash = await bcrypt.hash("Student@123", 10);

  // 1. Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@edumanage.edu",
      passwordHash: adminHash,
      name: "Dr. Sarah Jenkins",
      role: Role.ADMIN,
      isActive: true,
    },
  });

  // 2. Subjects
  const subjectDefs = [
    { name: "Mathematics", code: "MATH-101", creditHours: 5, description: "Algebra, Geometry, and Analytical Thinking" },
    { name: "English Literature", code: "ENG-102", creditHours: 4, description: "Reading comprehension, grammar, and composition" },
    { name: "Physics", code: "PHY-103", creditHours: 4, description: "Mechanics, Optics, and Electricity" },
    { name: "Chemistry", code: "CHM-104", creditHours: 4, description: "Organic, Inorganic, and Physical Chemistry" },
    { name: "Computer Science", code: "CS-105", creditHours: 4, description: "Programming fundamentals, algorithms, and data structures" },
    { name: "Biology", code: "BIO-106", creditHours: 4, description: "Cell biology, genetics, and human anatomy" },
    { name: "History", code: "HIS-107", creditHours: 3, description: "World history and modern civilizations" },
  ];

  const subjects: Record<string, { id: string; name: string; code: string }> = {};
  for (const s of subjectDefs) {
    const created = await prisma.subject.create({ data: s });
    subjects[s.code] = created;
  }

  // 3. Teachers (6 teachers, each with login account)
  const teacherDefs = [
    {
      teacherCode: "TCH-001",
      fullName: "Prof. Marcus Vance",
      email: "teacher@edumanage.edu",
      phone: "+1 (555) 201-4401",
      qualification: "M.Sc. Applied Mathematics",
      primarySubject: "Mathematics",
      joiningDate: fixedDate(2019, 8, 12),
    },
    {
      teacherCode: "TCH-002",
      fullName: "Ms. Elena Rostova",
      email: "elena.rostova@edumanage.edu",
      phone: "+1 (555) 201-4402",
      qualification: "M.A. English Literature",
      primarySubject: "English Literature",
      joiningDate: fixedDate(2020, 7, 15),
    },
    {
      teacherCode: "TCH-003",
      fullName: "Dr. Alan Sterling",
      email: "alan.sterling@edumanage.edu",
      phone: "+1 (555) 201-4403",
      qualification: "Ph.D. Theoretical Physics",
      primarySubject: "Physics",
      joiningDate: fixedDate(2018, 9, 1),
    },
    {
      teacherCode: "TCH-004",
      fullName: "Mrs. Priya Nair",
      email: "priya.nair@edumanage.edu",
      phone: "+1 (555) 201-4404",
      qualification: "M.Sc. Organic Chemistry",
      primarySubject: "Chemistry",
      joiningDate: fixedDate(2021, 6, 20),
    },
    {
      teacherCode: "TCH-005",
      fullName: "Mr. David Chen",
      email: "david.chen@edumanage.edu",
      phone: "+1 (555) 201-4405",
      qualification: "M.S. Computer Science",
      primarySubject: "Computer Science",
      joiningDate: fixedDate(2022, 1, 10),
    },
    {
      teacherCode: "TCH-006",
      fullName: "Ms. Maria Garcia",
      email: "maria.garcia@edumanage.edu",
      phone: "+1 (555) 201-4406",
      qualification: "M.Sc. Molecular Biology",
      primarySubject: "Biology",
      joiningDate: fixedDate(2020, 8, 25),
    },
  ];

  const teachers = [];
  for (const t of teacherDefs) {
    const user = await prisma.user.create({
      data: {
        email: t.email,
        passwordHash: teacherHash,
        name: t.fullName,
        role: Role.TEACHER,
        isActive: true,
      },
    });
    const teacher = await prisma.teacher.create({
      data: {
        ...t,
        userId: user.id,
      },
    });
    teachers.push(teacher);
  }

  // 4. Classes (6 classes across Grades 8–12)
  const classDefs = [
    { name: "Grade 8", section: "A", gradeLevel: 8, roomNumber: "Room 101", capacity: 32, teacherId: teachers[1].id },
    { name: "Grade 9", section: "A", gradeLevel: 9, roomNumber: "Room 105", capacity: 35, teacherId: teachers[3].id },
    { name: "Grade 10", section: "A", gradeLevel: 10, roomNumber: "Room 201", capacity: 35, teacherId: teachers[0].id },
    { name: "Grade 10", section: "B", gradeLevel: 10, roomNumber: "Room 202", capacity: 35, teacherId: teachers[4].id },
    { name: "Grade 11", section: "A", gradeLevel: 11, roomNumber: "Room 301", capacity: 30, teacherId: teachers[2].id },
    { name: "Grade 12", section: "A", gradeLevel: 12, roomNumber: "Room 305", capacity: 30, teacherId: teachers[5].id },
  ];

  const classes = [];
  for (const c of classDefs) {
    const created = await prisma.class.create({
      data: {
        ...c,
        academicYear: "2025-2026",
      },
    });
    classes.push(created);
  }

  // 5. Assign Subjects & Teachers to Classes
  const classSubjectAssignments = [
    // Grade 10 A (Primary teacher Marcus Vance teaches Math)
    { classIdx: 2, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 2, subjectCode: "ENG-102", teacherIdx: 1 },
    { classIdx: 2, subjectCode: "PHY-103", teacherIdx: 2 },
    { classIdx: 2, subjectCode: "CHM-104", teacherIdx: 3 },
    { classIdx: 2, subjectCode: "CS-105", teacherIdx: 4 },
    // Grade 10 B
    { classIdx: 3, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 3, subjectCode: "ENG-102", teacherIdx: 1 },
    { classIdx: 3, subjectCode: "CS-105", teacherIdx: 4 },
    { classIdx: 3, subjectCode: "BIO-106", teacherIdx: 5 },
    { classIdx: 3, subjectCode: "HIS-107", teacherIdx: 1 },
    // Grade 11 A
    { classIdx: 4, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 4, subjectCode: "PHY-103", teacherIdx: 2 },
    { classIdx: 4, subjectCode: "CHM-104", teacherIdx: 3 },
    { classIdx: 4, subjectCode: "CS-105", teacherIdx: 4 },
    // Grade 12 A
    { classIdx: 5, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 5, subjectCode: "PHY-103", teacherIdx: 2 },
    { classIdx: 5, subjectCode: "CHM-104", teacherIdx: 3 },
    { classIdx: 5, subjectCode: "BIO-106", teacherIdx: 5 },
    // Grade 8 A
    { classIdx: 0, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 0, subjectCode: "ENG-102", teacherIdx: 1 },
    { classIdx: 0, subjectCode: "HIS-107", teacherIdx: 1 },
    { classIdx: 0, subjectCode: "BIO-106", teacherIdx: 5 },
    // Grade 9 A
    { classIdx: 1, subjectCode: "MATH-101", teacherIdx: 0 },
    { classIdx: 1, subjectCode: "ENG-102", teacherIdx: 1 },
    { classIdx: 1, subjectCode: "PHY-103", teacherIdx: 2 },
    { classIdx: 1, subjectCode: "CHM-104", teacherIdx: 3 },
  ];

  for (const cs of classSubjectAssignments) {
    await prisma.classSubject.create({
      data: {
        classId: classes[cs.classIdx].id,
        subjectId: subjects[cs.subjectCode].id,
        teacherId: teachers[cs.teacherIdx].id,
      },
    });
  }

  // 6. Students (30 realistic students distributed across 6 classes)
  const studentSeedList = [
    { name: "Jordan Smith", email: "student@edumanage.edu", gender: Gender.MALE, dob: [2010, 4, 15], classIdx: 2, guardian: "Robert Smith", phone: "+1 (555) 301-1001", gPhone: "+1 (555) 301-9001", address: "412 Oakwood Avenue, Springfield" },
    { name: "Ava Patel", email: "ava.patel@edumanage.edu", gender: Gender.FEMALE, dob: [2010, 7, 22], classIdx: 2, guardian: "Rajesh Patel", phone: "+1 (555) 301-1002", gPhone: "+1 (555) 301-9002", address: "88 Maple Drive, Springfield" },
    { name: "Liam Johnson", email: "liam.johnson@edumanage.edu", gender: Gender.MALE, dob: [2010, 1, 9], classIdx: 2, guardian: "Claire Johnson", phone: "+1 (555) 301-1003", gPhone: "+1 (555) 301-9003", address: "190 Pine Street, Springfield" },
    { name: "Sophia Williams", email: "sophia.williams@edumanage.edu", gender: Gender.FEMALE, dob: [2010, 11, 3], classIdx: 2, guardian: "Mark Williams", phone: "+1 (555) 301-1004", gPhone: "+1 (555) 301-9004", address: "55 Cedar Lane, Springfield" },
    { name: "Noah Brown", email: "noah.brown@edumanage.edu", gender: Gender.MALE, dob: [2010, 6, 18], classIdx: 2, guardian: "Hannah Brown", phone: "+1 (555) 301-1005", gPhone: "+1 (555) 301-9005", address: "27 Birch Court, Springfield" },

    { name: "Emma Davis", email: "emma.davis@edumanage.edu", gender: Gender.FEMALE, dob: [2010, 2, 14], classIdx: 3, guardian: "Thomas Davis", phone: "+1 (555) 301-1006", gPhone: "+1 (555) 301-9006", address: "604 Elm Road, Springfield" },
    { name: "Ethan Miller", email: "ethan.miller@edumanage.edu", gender: Gender.MALE, dob: [2010, 9, 28], classIdx: 3, guardian: "Sandra Miller", phone: "+1 (555) 301-1007", gPhone: "+1 (555) 301-9007", address: "71 Walnut Ave, Springfield" },
    { name: "Mia Wilson", email: "mia.wilson@edumanage.edu", gender: Gender.FEMALE, dob: [2010, 5, 5], classIdx: 3, guardian: "Daniel Wilson", phone: "+1 (555) 301-1008", gPhone: "+1 (555) 301-9008", address: "319 Spruce St, Springfield" },
    { name: "Oliver Moore", email: "oliver.moore@edumanage.edu", gender: Gender.MALE, dob: [2010, 8, 12], classIdx: 3, guardian: "Karen Moore", phone: "+1 (555) 301-1009", gPhone: "+1 (555) 301-9009", address: "145 Chestnut Blvd, Springfield" },
    { name: "Isabella Taylor", email: "isabella.taylor@edumanage.edu", gender: Gender.FEMALE, dob: [2010, 12, 19], classIdx: 3, guardian: "James Taylor", phone: "+1 (555) 301-1010", gPhone: "+1 (555) 301-9010", address: "902 Willow Way, Springfield" },

    { name: "Lucas Anderson", email: "lucas.anderson@edumanage.edu", gender: Gender.MALE, dob: [2009, 3, 21], classIdx: 4, guardian: "Paul Anderson", phone: "+1 (555) 301-1011", gPhone: "+1 (555) 301-9011", address: "118 Aspen Drive, Springfield" },
    { name: "Amelia Thomas", email: "amelia.thomas@edumanage.edu", gender: Gender.FEMALE, dob: [2009, 10, 8], classIdx: 4, guardian: "Rachel Thomas", phone: "+1 (555) 301-1012", gPhone: "+1 (555) 301-9012", address: "221 Poplar Lane, Springfield" },
    { name: "Benjamin Jackson", email: "benjamin.jackson@edumanage.edu", gender: Gender.MALE, dob: [2009, 6, 30], classIdx: 4, guardian: "Kevin Jackson", phone: "+1 (555) 301-1013", gPhone: "+1 (555) 301-9013", address: "450 Magnolia Rd, Springfield" },
    { name: "Charlotte White", email: "charlotte.white@edumanage.edu", gender: Gender.FEMALE, dob: [2009, 1, 17], classIdx: 4, guardian: "Laura White", phone: "+1 (555) 301-1014", gPhone: "+1 (555) 301-9014", address: "78 Sycamore St, Springfield" },
    { name: "Elijah Harris", email: "elijah.harris@edumanage.edu", gender: Gender.MALE, dob: [2009, 7, 4], classIdx: 4, guardian: "Brian Harris", phone: "+1 (555) 301-1015", gPhone: "+1 (555) 301-9015", address: "633 Cypress Ave, Springfield" },

    { name: "Harper Martin", email: "harper.martin@edumanage.edu", gender: Gender.FEMALE, dob: [2008, 4, 25], classIdx: 5, guardian: "Steven Martin", phone: "+1 (555) 301-1016", gPhone: "+1 (555) 301-9016", address: "14 Redwood Terr, Springfield" },
    { name: "James Thompson", email: "james.thompson@edumanage.edu", gender: Gender.MALE, dob: [2008, 8, 9], classIdx: 5, guardian: "Linda Thompson", phone: "+1 (555) 301-1017", gPhone: "+1 (555) 301-9017", address: "390 Hickory Ln, Springfield" },
    { name: "Evelyn Garcia", email: "evelyn.garcia@edumanage.edu", gender: Gender.FEMALE, dob: [2008, 2, 11], classIdx: 5, guardian: "Carlos Garcia", phone: "+1 (555) 301-1018", gPhone: "+1 (555) 301-9018", address: "517 Juniper Ct, Springfield" },
    { name: "Alexander Lee", email: "alexander.lee@edumanage.edu", gender: Gender.MALE, dob: [2008, 11, 23], classIdx: 5, guardian: "Grace Lee", phone: "+1 (555) 301-1019", gPhone: "+1 (555) 301-9019", address: "802 Laurel Dr, Springfield" },
    { name: "Abigail Clark", email: "abigail.clark@edumanage.edu", gender: Gender.FEMALE, dob: [2008, 5, 16], classIdx: 5, guardian: "Peter Clark", phone: "+1 (555) 301-1020", gPhone: "+1 (555) 301-9020", address: "99 Linden St, Springfield" },

    { name: "Daniel Lewis", email: "daniel.lewis@edumanage.edu", gender: Gender.MALE, dob: [2012, 3, 12], classIdx: 0, guardian: "Nancy Lewis", phone: "+1 (555) 301-1021", gPhone: "+1 (555) 301-9021", address: "212 Acacia Way, Springfield" },
    { name: "Emily Robinson", email: "emily.robinson@edumanage.edu", gender: Gender.FEMALE, dob: [2012, 9, 5], classIdx: 0, guardian: "George Robinson", phone: "+1 (555) 301-1022", gPhone: "+1 (555) 301-9022", address: "44 Hawthorne Ave, Springfield" },
    { name: "Matthew Walker", email: "matthew.walker@edumanage.edu", gender: Gender.MALE, dob: [2012, 12, 2], classIdx: 0, guardian: "Betty Walker", phone: "+1 (555) 301-1023", gPhone: "+1 (555) 301-9023", address: "375 Alder Rd, Springfield" },
    { name: "Chloe Perez", email: "chloe.perez@edumanage.edu", gender: Gender.FEMALE, dob: [2012, 6, 20], classIdx: 0, guardian: "Miguel Perez", phone: "+1 (555) 301-1024", gPhone: "+1 (555) 301-9024", address: "128 Dogwood Ln, Springfield" },
    { name: "Henry Hall", email: "henry.hall@edumanage.edu", gender: Gender.MALE, dob: [2012, 1, 29], classIdx: 0, guardian: "Diane Hall", phone: "+1 (555) 301-1025", gPhone: "+1 (555) 301-9025", address: "640 Hemlock Dr, Springfield" },

    { name: "Scarlett Young", email: "scarlett.young@edumanage.edu", gender: Gender.FEMALE, dob: [2011, 4, 7], classIdx: 1, guardian: "Andrew Young", phone: "+1 (555) 301-1026", gPhone: "+1 (555) 301-9026", address: "715 Sequoia St, Springfield" },
    { name: "Jackson Allen", email: "jackson.allen@edumanage.edu", gender: Gender.MALE, dob: [2011, 10, 15], classIdx: 1, guardian: "Michelle Allen", phone: "+1 (555) 301-1027", gPhone: "+1 (555) 301-9027", address: "33 Chestnut Hill, Springfield" },
    { name: "Grace King", email: "grace.king@edumanage.edu", gender: Gender.FEMALE, dob: [2011, 7, 19], classIdx: 1, guardian: "Edward King", phone: "+1 (555) 301-1028", gPhone: "+1 (555) 301-9028", address: "504 Orchard Ln, Springfield" },
    { name: "Sebastian Wright", email: "sebastian.wright@edumanage.edu", gender: Gender.MALE, dob: [2011, 2, 24], classIdx: 1, guardian: "Olivia Wright", phone: "+1 (555) 301-1029", gPhone: "+1 (555) 301-9029", address: "842 Meadowbrook Rd, Springfield" },
    { name: "Zoe Scott", email: "zoe.scott@edumanage.edu", gender: Gender.FEMALE, dob: [2011, 8, 30], classIdx: 1, guardian: "Timothy Scott", phone: "+1 (555) 301-1030", gPhone: "+1 (555) 301-9030", address: "166 Parkview Ave, Springfield" },
  ];

  const students = [];
  for (let i = 0; i < studentSeedList.length; i++) {
    const s = studentSeedList[i];
    const studentCode = `STU-2026-${String(i + 1).padStart(3, "0")}`;
    // Give login accounts to first 6 students including Jordan Smith (student@edumanage.edu)
    let userId: string | undefined;
    if (i < 6) {
      const user = await prisma.user.create({
        data: {
          email: s.email,
          passwordHash: studentHash,
          name: s.name,
          role: Role.STUDENT,
          isActive: true,
        },
      });
      userId = user.id;
    }

    const created = await prisma.student.create({
      data: {
        studentCode,
        userId,
        fullName: s.name,
        email: s.email,
        phone: s.phone,
        gender: s.gender,
        dateOfBirth: fixedDate(s.dob[0], s.dob[1], s.dob[2]),
        address: s.address,
        classId: classes[s.classIdx].id,
        admissionDate: dateOnly(-(30 + (studentSeedList.length - i) * 7)),
        guardianName: s.guardian,
        guardianPhone: s.gPhone,
      },
    });
    students.push(created);
  }

  // 7. Attendance records for last 10 school days + today
  const dayOffsets: number[] = [];
  let cursor = 0;
  while (dayOffsets.length < 10) {
    const d = dateOnly(cursor);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      dayOffsets.push(cursor);
    } else if (cursor === 0) {
      // Include today even if weekend so "Today's Attendance" KPI has data
      dayOffsets.push(cursor);
    }
    cursor -= 1;
  }

  const attendanceBatch = [];
  for (let dIdx = 0; dIdx < dayOffsets.length; dIdx++) {
    const day = dateOnly(dayOffsets[dIdx]);
    for (let sIdx = 0; sIdx < students.length; sIdx++) {
      const student = students[sIdx];
      const seedVal = (sIdx * 17 + dIdx * 13) % 20;
      let status: AttendanceStatus = AttendanceStatus.PRESENT;
      let remarks: string | null = null;
      if (seedVal === 0 || (sIdx % 7 === 0 && dIdx % 3 === 1)) {
        status = AttendanceStatus.ABSENT;
        remarks = "Parent notified";
      } else if (seedVal === 1 || seedVal === 2) {
        status = AttendanceStatus.LATE;
        remarks = "Arrived 15 mins late";
      }
      // Make Grade 10 B slightly lower today so chart shows visual contrast
      if (dIdx === 0 && student.classId === classes[3].id && sIdx % 5 === 1) {
        status = AttendanceStatus.ABSENT;
        remarks = "Medical leave";
      }
      attendanceBatch.push({
        studentId: student.id,
        classId: student.classId,
        date: day,
        status,
        remarks,
        markedById: teachers[0].userId ?? adminUser.id,
      });
    }
  }
  await prisma.attendance.createMany({ data: attendanceBatch });

  // 8. Examinations + ExamSubjects + ExamResults
  const examConfigs = [
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 2,
      start: fixedDate(2025, 10, 14),
      end: fixedDate(2025, 10, 22),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "ENG-102", "PHY-103", "CHM-104", "CS-105"],
    },
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 3,
      start: fixedDate(2025, 10, 14),
      end: fixedDate(2025, 10, 22),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "ENG-102", "CS-105", "BIO-106"],
    },
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 4,
      start: fixedDate(2025, 10, 15),
      end: fixedDate(2025, 10, 24),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "PHY-103", "CHM-104", "CS-105"],
    },
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 5,
      start: fixedDate(2025, 10, 15),
      end: fixedDate(2025, 10, 24),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "PHY-103", "CHM-104", "BIO-106"],
    },
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 0,
      start: fixedDate(2025, 10, 16),
      end: fixedDate(2025, 10, 21),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "ENG-102", "HIS-107", "BIO-106"],
    },
    {
      name: "Mid-Term Examination 2025",
      term: "Term 1",
      classIdx: 1,
      start: fixedDate(2025, 10, 16),
      end: fixedDate(2025, 10, 21),
      status: ExamStatus.COMPLETED,
      subjectCodes: ["MATH-101", "ENG-102", "PHY-103", "CHM-104"],
    },
    {
      name: "Final Semester Examination",
      term: "Term 2",
      classIdx: 2,
      start: dateOnly(15),
      end: dateOnly(25),
      status: ExamStatus.SCHEDULED,
      subjectCodes: ["MATH-101", "ENG-102", "PHY-103", "CHM-104", "CS-105"],
    },
  ];

  const teacherUserId = teachers[0].userId ?? adminUser.id;
  for (let eIdx = 0; eIdx < examConfigs.length; eIdx++) {
    const cfg = examConfigs[eIdx];
    const targetClass = classes[cfg.classIdx];
    const exam = await prisma.examination.create({
      data: {
        name: cfg.name,
        term: cfg.term,
        academicYear: "2025-2026",
        classId: targetClass.id,
        startDate: cfg.start,
        endDate: cfg.end,
        description: `${cfg.term} comprehensive assessment for ${targetClass.name} - ${targetClass.section}`,
        status: cfg.status,
      },
    });

    for (let j = 0; j < cfg.subjectCodes.length; j++) {
      const code = cfg.subjectCodes[j];
      const examDate = new Date(cfg.start);
      examDate.setUTCDate(examDate.getUTCDate() + j);
      await prisma.examSubject.create({
        data: {
          examinationId: exam.id,
          subjectId: subjects[code].id,
          maxMarks: 100,
          passingMarks: 40,
          examDate,
        },
      });
    }

    if (cfg.status === ExamStatus.COMPLETED) {
      const classStudents = students.filter((s) => s.classId === targetClass.id);
      for (let sIdx = 0; sIdx < classStudents.length; sIdx++) {
        const student = classStudents[sIdx];
        for (let subIdx = 0; subIdx < cfg.subjectCodes.length; subIdx++) {
          const code = cfg.subjectCodes[subIdx];
          const baseScore = 62 + ((sIdx * 11 + subIdx * 7 + eIdx * 5) % 34);
          const marks = Math.min(98, Math.max(42, baseScore));
          // Make Jordan Smith perform strongly
          const finalMarks = student.email === "student@edumanage.edu" ? Math.min(96, 82 + subIdx * 3) : marks;
          await prisma.examResult.create({
            data: {
              examinationId: exam.id,
              studentId: student.id,
              subjectId: subjects[code].id,
              marksObtained: finalMarks,
              maxMarks: 100,
              grade: calculateGrade(finalMarks),
              remarks: finalMarks >= 85 ? "Excellent performance" : finalMarks >= 70 ? "Good progress" : "Keep improving",
              enteredById: teacherUserId,
            },
          });
        }
      }
    }
  }

  // 9. Fees & FeePayments
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const tuitionTotal = 2400;
    const labTotal = 350;

    let tuitionPaid = tuitionTotal;
    let tuitionStatus: FeeStatus = FeeStatus.PAID;
    let dueOffset = 30;

    if (i % 5 === 0) {
      tuitionPaid = 1200;
      tuitionStatus = FeeStatus.PARTIALLY_PAID;
      dueOffset = 10;
    } else if (i % 4 === 0) {
      tuitionPaid = 0;
      tuitionStatus = FeeStatus.PENDING;
      dueOffset = -8; // overdue
    } else if (i % 3 === 0) {
      tuitionPaid = 1500;
      tuitionStatus = FeeStatus.PARTIALLY_PAID;
      dueOffset = -3; // overdue partial
    }

    const tuitionFee = await prisma.fee.create({
      data: {
        studentId: student.id,
        title: "Annual Tuition Fee - Term 1",
        academicYear: "2025-2026",
        category: "Tuition",
        totalAmount: tuitionTotal,
        paidAmount: tuitionPaid,
        dueDate: dateOnly(dueOffset),
        status: tuitionStatus,
        notes: "Standard academic semester tuition fee",
      },
    });

    if (tuitionPaid > 0) {
      const firstInstallment = tuitionStatus === FeeStatus.PAID ? 1400 : tuitionPaid;
      await prisma.feePayment.create({
        data: {
          feeId: tuitionFee.id,
          amount: firstInstallment,
          paymentDate: dateOnly(-25),
          paymentMethod: i % 2 === 0 ? PaymentMethod.BANK_TRANSFER : PaymentMethod.CARD,
          referenceNumber: `PAY-${202600 + i}-A`,
          notes: "Initial fee installment",
          recordedById: adminUser.id,
        },
      });
      if (tuitionStatus === FeeStatus.PAID) {
        await prisma.feePayment.create({
          data: {
            feeId: tuitionFee.id,
            amount: tuitionPaid - firstInstallment,
            paymentDate: dateOnly(-10),
            paymentMethod: PaymentMethod.ONLINE,
            referenceNumber: `PAY-${202600 + i}-B`,
            notes: "Final balance settlement",
            recordedById: adminUser.id,
          },
        });
      }
    }

    // Add Lab & Technology fee for first 12 students
    if (i < 12) {
      const isPaid = i % 2 === 0;
      const labFee = await prisma.fee.create({
        data: {
          studentId: student.id,
          title: "Science Lab & Library Fee",
          academicYear: "2025-2026",
          category: "Laboratory",
          totalAmount: labTotal,
          paidAmount: isPaid ? labTotal : 0,
          dueDate: dateOnly(isPaid ? 14 : -5),
          status: isPaid ? FeeStatus.PAID : FeeStatus.PENDING,
          notes: "Annual laboratory equipment and digital library access",
        },
      });
      if (isPaid) {
        await prisma.feePayment.create({
          data: {
            feeId: labFee.id,
            amount: labTotal,
            paymentDate: dateOnly(-12),
            paymentMethod: PaymentMethod.CASH,
            referenceNumber: `LAB-${202600 + i}`,
            notes: "Paid at accounts office",
            recordedById: adminUser.id,
          },
        });
      }
    }
  }

  console.log("Seed completed successfully!");
  console.log("Demo accounts:");
  console.log("  Admin:   admin@edumanage.edu / Admin@123");
  console.log("  Teacher: teacher@edumanage.edu / Teacher@123");
  console.log("  Student: student@edumanage.edu / Student@123");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
