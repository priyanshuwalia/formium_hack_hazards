import prisma from "../../config/db.js";

export const updateUser = async (userId: string, data: { name?: string; bio?: string; profilePicture?: string }) => {
    return await prisma.user.update({
        where: { id: userId },
        data,
        select: { id: true, email: true, name: true, bio: true, profilePicture: true }
    });
};

export const deleteUser = async (userId: string) => {
    
    
    
    
    
    return await prisma.user.delete({
        where: { id: userId }
    });
};
