import { Text } from "@chakra-ui/react"
import { useState, useEffect } from "react";
import { Navbar } from "../components/Navbar";

export const Home = () => {
    const [message, setMessage] = useState("");

    const fetchMessage = async () => {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/`)
        const data = await response.json();
        setMessage(data.message);
    }

    useEffect(() => {
        fetchMessage();
    }, []);

    return (
        <>
            <Navbar />
            <Text>{message}</Text>
        </>
    )
}