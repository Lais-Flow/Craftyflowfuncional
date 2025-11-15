'use client';

import { FinanceiroModal } from "@/components/core/FinanceiroModal";
import { useEffect, useState } from "react";

export const FinanceiroModalProvider = () => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return null;
    }

    return (
        <>
            <FinanceiroModal />
        </>
    )
}
