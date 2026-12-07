export interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
}

export interface SigninInput {
  email: string;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignupInput(raw: unknown): {
  data?: SignupInput;
  errors?: AuthFieldErrors;
} {
  const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const errors: AuthFieldErrors = {};

  if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > 80) {
    errors.name = "Name must be at most 80 characters.";
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (password.length > 128) {
    errors.password = "Password must be at most 128 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return { data: { name, email, password } };
}

export function validateSigninInput(raw: unknown): {
  data?: SigninInput;
  errors?: AuthFieldErrors;
} {
  const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const errors: AuthFieldErrors = {};

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return { data: { email, password } };
}

export function validateTodoTitle(raw: unknown): {
  title?: string;
  error?: string;
} {
  const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;
  const title = typeof body.title === "string" ? body.title.trim() : "";

  if (!title) {
    return { error: "Todo title is required." };
  }
  if (title.length > 200) {
    return { error: "Todo title must be at most 200 characters." };
  }

  return { title };
}

export function validateTodoPatch(raw: unknown): {
  data?: { title?: string; completed?: boolean };
  error?: string;
} {
  if (typeof raw !== "object" || raw === null) {
    return { error: "Invalid request payload." };
  }

  const body = raw as Record<string, unknown>;
  const updates: { title?: string; completed?: boolean } = {};

  if ("title" in body) {
    if (typeof body.title !== "string") {
      return { error: "Todo title must be a string." };
    }
    const trimmed = body.title.trim();
    if (!trimmed) {
      return { error: "Todo title cannot be empty." };
    }
    if (trimmed.length > 200) {
      return { error: "Todo title must be at most 200 characters." };
    }
    updates.title = trimmed;
  }

  if ("completed" in body) {
    if (typeof body.completed !== "boolean") {
      return { error: "Completed status must be a boolean." };
    }
    updates.completed = body.completed;
  }

  if (updates.title === undefined && updates.completed === undefined) {
    return { error: "Provide a title or completed status to update." };
  }

  return { data: updates };
}

/**
 * Ensures post-auth redirects stay on same-origin relative paths.
 */
export function getSafeRedirectPath(
  rawNext: string | string[] | undefined,
  fallback = "/dashboard"
): string {
  const value = Array.isArray(rawNext) ? rawNext[0] : rawNext;
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  return value;
}
