import { NextRequest, NextResponse } from 'next/server';
import { memoryStorageService } from '../../../features/memory/services/memory-storage';

/**
 * GET /api/memory/[id]
 * Get a specific memory by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const memory = await memoryStorageService.getMemory(id);
    
    if (!memory) {
      return NextResponse.json(
        { error: 'Memory not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(memory);
  } catch (error) {
    console.error('[Memory API] Failed to get memory:', error);
    return NextResponse.json(
      { error: 'Failed to get memory' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/memory/[id]
 * Update a specific memory
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const updates = await request.json();
    
    // Check if memory exists
    const existingMemory = await memoryStorageService.getMemory(id);
    if (!existingMemory) {
      return NextResponse.json(
        { error: 'Memory not found' },
        { status: 404 }
      );
    }
    
    // Update memory
    const updatedMemory = await memoryStorageService.updateMemory(id, {
      content: updates.content,
      category: updates.category,
      relevanceScore: updates.relevanceScore,
      isActive: updates.isActive
    });
    
    console.log('[Memory API] Updated memory:', id);
    
    return NextResponse.json(updatedMemory);
  } catch (error) {
    console.error('[Memory API] Failed to update memory:', error);
    return NextResponse.json(
      { error: 'Failed to update memory' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/memory/[id]
 * Delete a specific memory (soft delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if memory exists
    const existingMemory = await memoryStorageService.getMemory(id);
    if (!existingMemory) {
      return NextResponse.json(
        { error: 'Memory not found' },
        { status: 404 }
      );
    }
    
    // Soft delete (set isActive to false)
    await memoryStorageService.deleteMemory(id);
    
    console.log('[Memory API] Deleted memory:', id);
    
    return NextResponse.json({ success: true, message: 'Memory deleted successfully' });
  } catch (error) {
    console.error('[Memory API] Failed to delete memory:', error);
    return NextResponse.json(
      { error: 'Failed to delete memory' },
      { status: 500 }
    );
  }
}