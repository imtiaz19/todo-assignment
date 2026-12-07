import { NextResponse } from "next/server";
import { createAuthSessionResponse, verifyPassword } from "@/lib/auth";
import { validateSigninInput } from "@/lib/validation";
import { findUserByEmailWithPassword } from "@/models/User";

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

  const { data, errors } = validateSigninInput(body);
  if (!data) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: errors },
      { status: 400 }
    );
  }

  try {
    const user = await findUserByEmailWithPassword(data.email);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isPasswordValid = await verifyPassword(data.password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    return await createAuthSessionResponse(user, 200);
  } catch (error) {
    console.error("Signin error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
