import { Controller, Get, Post, Body, ParseIntPipe, Delete, Param, Patch } from '@nestjs/common';
import { UsersService } from './users.service';
import type { User } from './users.service';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    getAllUsers(): User[] {
        return this.usersService.findAll();
    }

    // Get one user by ID
    @Get(':id')
    getUser(@Param('id', ParseIntPipe) id: number) {
        return this.usersService.findOne(id);
    }

    @Post()
    createUser(@Body() body: { name: string }): User {
        return this.usersService.create(body);
    }

    @Patch(':id')
    updateUser(@Param('id', ParseIntPipe) id: number, @Body() body: { name?: string }) {
        return this.usersService.update(id, body);
    }

    @Delete(':id')
    deleteUser(@Param('id', ParseIntPipe) id: number) {
        return this.usersService.remove(id);
    }
}
