import { Injectable, NotFoundException } from '@nestjs/common';

export interface User {
    id: number;
    name: string;
}

@Injectable()
export class UsersService {
    private users: User[] = [
        { id: 1, name: 'Fakhar' },
        { id: 2, name: 'Zaman' },
    ];

    findAll() {
        return this.users;
    }

    findOne(id: number) {
        const user = this.users.find((u) => u.id === id);
        if (!user) throw new NotFoundException(`User with ID ${id} not found`);
        return user;
    }

    create(user: { name: string }) {
        const newUser: User = { id: Date.now(), ...user };
        this.users.push(newUser);
        return newUser;
    }

    update(id: number, updatedUser: { name?: string }) {
        const user = this.findOne(id);
        if (updatedUser.name) user.name = updatedUser.name;
        return user;
    }

    remove(id: number) {
        const index = this.users.findIndex((u) => u.id === id);
        if (index === -1) throw new NotFoundException(`User with ID ${id} not found`);
        const deletedUser = this.users.splice(index, 1);
        return { message: 'User deleted successfully', user: deletedUser[0] };
    }
}
