// This component will be created
'use client';

import { AddItemModal } from "@/components/core/AddItemModal";
import { useEffect, useState } from "react";

export const AddItemModalProvider = () => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return null;
    }

    return (
        <>
            <AddItemModal />
        </>
    )
}
