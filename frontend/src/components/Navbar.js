import { useState, useEffect } from "react";
import useCookie from "react-use-cookie";
import { jwtDecode } from "jwt-decode";
import { Box, Menu, Text, Link } from "@chakra-ui/react";

export const Navbar = () => {
    const [username, setUsername] = useState("");
    const [userToken, setUserToken, removeUserToken] = useCookie('user_token', '');
    
    useEffect(() => {
        if (!userToken) return;

        try {
            const decoded = jwtDecode(userToken);

            setUsername(decoded.username);
        } catch (error) {
            console.error("Invalid token:", error);
            setUsername("");
        }
    }, [userToken]);
    
    return (
        <Box background="tomato" width="100%" padding="2" color="white">
            <Box display="flex" gap="2" justifyContent="space-between">
                <Text>Idea marketplace</Text>
                <Box display="flex" gap="2" justifyContent="flex-end">
                    {
                        username ? (
                            <>
                                <Text>{username}</Text>
                                <Text as="span"> | </Text>
                                <Link href="/logout" onClick={() => removeUserToken()}>Logout</Link>
                            </>
                        ) : (
                            <>
                                <Link href="/login">Login</Link>
                                <Text as="span"> | </Text>
                                <Link href="/register">Register</Link>
                            </>
                        )
                    }
                </Box>
            </Box>
            
            
        </Box>
    );
}