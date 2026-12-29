import React from 'react';
import { useSearchParams } from 'react-router-dom';
import UserChildrenPage from './UserChildren';

export default function SubUsersPage() {
    const [searchParams] = useSearchParams();
    const parentIdParam = searchParams.get('parentId');
    const parentId = parentIdParam ? Number(parentIdParam) : undefined;

    return <UserChildrenPage parentId={parentId} />;
}
