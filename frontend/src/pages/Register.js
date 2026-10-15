import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useCookie from "react-use-cookie";
import { Box, Button, Field, Heading, Input, Link, Stack, Text } from "@chakra-ui/react";
import { Navbar } from "../components/Navbar";

export const Register = () => {
    const navigate = useNavigate();
    const [, setUserToken] = useCookie('user_token', '');
    const [form, setForm] = useState({ username: "", password: "", confirmPassword: "" });
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError("");

        if (form.password !== form.confirmPassword) {
            setFieldErrors({ confirmPassword: "Passwords do not match" });
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/signup/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: form.username,
                    password: form.password,
                }),
            });
            const data = await response.json();

            if (!response.ok) {
                if (Array.isArray(data.detail)) {
                    // FastAPI validation errors: map each to its field
                    const errors = {};
                    for (const error of data.detail) {
                        errors[error.loc[error.loc.length - 1]] = error.msg;
                    }
                    setFieldErrors(errors);
                } else {
                    setFormError(data.detail || "Signup failed");
                }
                return;
            }

            setUserToken(data.access_token, { days: 1 });
            navigate("/");
        } catch (error) {
            setFormError("Could not reach the server");
        } finally {
            setSubmitting(false);
        }
    }

    const fields = [
        { name: "username", label: "Username", type: "text", autoComplete: "username" },
        { name: "password", label: "Password", type: "password", autoComplete: "new-password", helper: "At least 8 characters" },
        { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
    ];

    return (
        <>
            <Navbar />
            <Box maxWidth="sm" marginX="auto" marginTop="10" padding="4">
                <Heading marginBottom="6">Create an account</Heading>
                <form onSubmit={handleSubmit}>
                    <Stack gap="4">
                        {fields.map(({ name, label, type, autoComplete, helper }) => (
                            <Field.Root key={name} required invalid={!!fieldErrors[name]}>
                                <Field.Label>{label}</Field.Label>
                                <Input
                                    name={name}
                                    type={type}
                                    autoComplete={autoComplete}
                                    value={form[name]}
                                    onChange={handleChange}
                                />
                                {helper && !fieldErrors[name] && <Field.HelperText>{helper}</Field.HelperText>}
                                <Field.ErrorText>{fieldErrors[name]}</Field.ErrorText>
                            </Field.Root>
                        ))}
                        {formError && <Text color="red.500">{formError}</Text>}
                        <Button type="submit" loading={submitting}>Sign up</Button>
                        <Text>
                            Already have an account? <Link href="/login">Log in</Link>
                        </Text>
                    </Stack>
                </form>
            </Box>
        </>
    )
}
