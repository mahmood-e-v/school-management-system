"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";

export async function authenticate(
    prevState: string | undefined,
    formData: FormData
) {
    try {
        console.log("Authenticate action called");
        await signIn("credentials", {
            email: formData.get('email'),
            password: formData.get('password'),
            redirectTo: "/dashboard",
        });
    } catch (error) {
        if (error instanceof AuthError) {
            console.log("AuthError caught:", error.type);
            switch (error.type) {
                case "CredentialsSignin":
                    return "The email or password is not correct.";
                default:
                    return "Sign in failed. Try again in a moment.";
            }
        }
        console.log("Non-AuthError caught (likely redirect):", error);
        throw error;
    }
}
