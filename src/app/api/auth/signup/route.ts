import { NextResponse } from "next/server";
import { createAuthSessionResponse, hashPassword } from "@/lib/auth";
import { validateSignupInput } from "@/lib/validation";
import {
  createUser,
  isDuplicateEmailError,
  userExistsByEmail,
} from "@/models/User";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const { data, errors } = validateSignupInput(body);
  if (!data) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: errors },
      { status: 400 }
    );
  }

  try {
    const exists = await userExistsByEmail(data.email);
    if (exists) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: { email: "An account with this email already exists." },
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);
    const user = await createUser({
      name: data.name,
      email: data.email,
      passwordHash,
    });

    return await createAuthSessionResponse(user, 201);
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: { email: "An account with this email already exists." },
        },
        { status: 409 }
      );
    }

    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
