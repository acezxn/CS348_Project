import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useCookie from "react-use-cookie";
import { jwtDecode } from "jwt-decode";
import { FiUser } from "react-icons/fi";
import { Box, Menu, Text, Link, Portal } from "@chakra-ui/react";

export const Navbar = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [userToken, setUserToken, removeUserToken] = useCookie('user_token', '');
    const [open, setOpen] = useState(false);

    const onLogout = () => {
        removeUserToken();
    }
    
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
        <Box background="tomato" width="100%" padding="2" paddingRight="6" color="white">
            <Box display="flex" gap="2" justifyContent="space-between">
                <Text>Idea marketplace</Text>
                <Box display="flex" gap="2" justifyContent="flex-end">
                    {
                        username ? (
                            <>
                                <Menu.Root open={open} onOpenChange={(e) => setOpen(e.open)}>
                                    <Menu.Trigger asChild>
                                        <Text display="inline-flex" alignItems="center" gap="2" cursor="pointer" outline="none" _focus={{ outline: "none", boxShadow: "none" }} _focusVisible={{ outline: "none", boxShadow: "none" }}>
                                            <FiUser aria-hidden="true" />
                                            {username}
                                        </Text>
                                    </Menu.Trigger>
                                    <Portal>
                                        <Menu.Positioner>
                                            <Menu.Content outline="none" _focusVisible={{ outline: "none", boxShadow: "none" }}>
                                                <Menu.Item><Link href="/profile">Profile</Link></Menu.Item>
                                                <Menu.Item><Link href="/settings">Settings</Link></Menu.Item>
                                                <Menu.Item><Link href="/" onClick={onLogout}>Logout</Link></Menu.Item>
                                            </Menu.Content>
                                        </Menu.Positioner>
                                    </Portal>
                                </Menu.Root>
                            </>
                        ) : (
                            <>
                                <Link href="/login">Login</Link>
                                <Text as="span"> | </Text>
                                <Link href="/signup">Sign Up</Link>
                            </>
                        )
                    }
                </Box>
            </Box>
            
            
        </Box>
    );
}