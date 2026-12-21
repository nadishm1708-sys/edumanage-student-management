import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]).default("STUDENT"),
  authorizationCode: z.string().trim().optional(),
  // Optional student profile fields if self-registering as student
  phone: z.string().trim().optional(),
  classId: z.string().trim().optional(),
});

export const studentSchema = z.object({
  studentCode: z.string().trim().min(2, "Student ID is required").max(40),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().min(5, "Phone number is required").max(40),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  dateOfBirth: z.string().min(8, "Date of birth is required"),
  address: z.string().trim().min(3, "Address is required").max(300),
  classId: z.string().min(1, "Please select a class"),
  admissionDate: z.string().min(8, "Admission date is required"),
  guardianName: z.string().trim().min(2, "Parent/guardian name is required"),
  guardianPhone: z.string().trim().min(5, "Parent contact number is required"),
  status: z.enum(["ACTIVE", "INACTIVE", "GRADUATED"]).default("ACTIVE"),
  createAccount: z.boolean().optional(),
  password: z.string().optional(),
});

export const teacherSchema = z.object({
  teacherCode: z.string().trim().min(2, "Teacher ID is required").max(40),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().min(5, "Phone number is required").max(40),
  qualification: z.string().trim().min(2, "Qualification is required"),
  primarySubject: z.string().trim().min(2, "Primary subject is required"),
  joiningDate: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  homeroomClassId: z.string().optional().nullable(),
  createAccount: z.boolean().optional(),
  password: z.string().optional(),
});

export const classSchema = z.object({
  name: z.string().trim().min(1, "Class name is required").max(60),
  section: z.string().trim().min(1, "Section is required").max(20),
  gradeLevel: z.coerce.number().int().min(1).max(16),
  roomNumber: z.string().trim().max(40).optional().nullable(),
  academicYear: z.string().trim().min(4).default("2025-2026"),
  capacity: z.coerce.number().int().min(1).max(200).default(35),
  teacherId: z.string().optional().nullable(),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(2, "Subject name is required").max(100),
  code: z.string().trim().min(2, "Subject code is required").max(30),
  creditHours: z.coerce.number().int().min(1).max(20).default(4),
  description: z.string().trim().max(400).optional().nullable(),
});

export const classSubjectSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  subjectId: z.string().min(1, "Subject is required"),
  teacherId: z.string().optional().nullable(),
});

export const attendanceBulkSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  date: z.string().min(8, "Date is required"),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(["PRESENT", "ABSENT", "LATE"]),
        remarks: z.string().max(200).optional().nullable(),
      })
    )
    .min(1, "At least one attendance record is required"),
});

export const examinationSchema = z.object({
  name: z.string().trim().min(2, "Exam name is required").max(120),
  term: z.string().trim().min(1, "Term is required").max(60),
  academicYear: z.string().trim().min(4).default("2025-2026"),
  classId: z.string().min(1, "Class is required"),
  startDate: z.string().min(8, "Start date is required"),
  endDate: z.string().min(8, "End date is required"),
  description: z.string().trim().max(400).optional().nullable(),
  status: z.enum(["SCHEDULED", "ONGOING", "COMPLETED"]).default("SCHEDULED"),
  subjects: z
    .array(
      z.object({
        subjectId: z.string().min(1),
        maxMarks: z.coerce.number().positive().max(1000).default(100),
        passingMarks: z.coerce.number().min(0).max(1000).default(40),
        examDate: z.string().optional().nullable(),
      })
    )
    .optional(),
});

export const examSubjectSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  maxMarks: z.coerce.number().positive().max(1000).default(100),
  passingMarks: z.coerce.number().min(0).max(1000).default(40),
  examDate: z.string().optional().nullable(),
});

export const examResultsBulkSchema = z.object({
  examinationId: z.string().min(1, "Examination is required"),
  subjectId: z.string().min(1, "Subject is required"),
  maxMarks: z.coerce.number().positive().max(1000),
  results: z
    .array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.coerce.number().min(0).max(1000),
        remarks: z.string().max(200).optional().nullable(),
      })
    )
    .min(1, "At least one result row is required"),
});

export const feeSchema = z.object({
  studentId: z.string().min(1, "Student is required"),
  title: z.string().trim().min(2, "Fee title is required").max(120),
  academicYear: z.string().trim().min(4).default("2025-2026"),
  category: z.string().trim().min(2).max(60).default("Tuition"),
  totalAmount: z.coerce.number().positive("Total amount must be greater than 0"),
  paidAmount: z.coerce.number().min(0).default(0),
  dueDate: z.string().min(8, "Due date is required"),
  notes: z.string().trim().max(400).optional().nullable(),
});

export const feePaymentSchema = z.object({
  amount: z.coerce.number().positive("Payment amount must be greater than 0"),
  paymentDate: z.string().min(8, "Payment date is required"),
  paymentMethod: z
    .enum(["CASH", "BANK_TRANSFER", "CARD", "CHEQUE", "ONLINE"])
    .default("CASH"),
  referenceNumber: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["ADMIN", "TEACHER", "STUDENT"]),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  role: z.enum(["ADMIN", "TEACHER", "STUDENT"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).optional().or(z.literal("")),
});
