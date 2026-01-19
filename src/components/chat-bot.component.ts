
import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';

@Component({
  selector: 'app-chat-bot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed bottom-6 right-6 z-50">
      <!-- Toggle Button -->
      <button 
        (click)="toggleChat()"
        class="w-14 h-14 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center shadow-2xl transition-transform active:scale-90"
        [class.rotate-90]="isOpen()"
      >
        @if (isOpen()) {
          <i class="fas fa-times text-xl text-white"></i>
        } @else {
          <i class="fas fa-comment-dots text-xl text-white"></i>
        }
      </button>

      <!-- Chat Window -->
      @if (isOpen()) {
        <div class="absolute bottom-20 right-0 w-80 md:w-96 h-[500px] bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300">
          <div class="p-4 border-b border-zinc-800 bg-zinc-800/50 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center">
              <i class="fas fa-robot text-xs text-white"></i>
            </div>
            <div>
              <h3 class="font-bold text-sm">Studio Assistant</h3>
              <p class="text-[10px] text-zinc-500 uppercase tracking-widest">Always Active</p>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto p-4 space-y-4" id="chat-container">
            @for (msg of messages(); track $index) {
              <div class="flex" [class.justify-end]="msg.role === 'user'">
                <div 
                  class="max-w-[85%] p-3 rounded-2xl text-sm"
                  [class.bg-zinc-800]="msg.role === 'assistant'"
                  [class.bg-indigo-600]="msg.role === 'user'"
                >
                  {{ msg.content }}
                </div>
              </div>
            }
            @if (isTyping()) {
              <div class="flex">
                <div class="bg-zinc-800 p-3 rounded-2xl text-sm italic text-zinc-500">
                  Thinking...
                </div>
              </div>
            }
          </div>

          <div class="p-4 border-t border-zinc-800">
            <form (submit)="sendMessage($event)" class="relative">
              <input 
                [(ngModel)]="userInput"
                name="chatInput"
                placeholder="Ask your assistant anything..."
                class="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-4 pr-12 text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
              >
              <button 
                type="submit"
                [disabled]="!userInput().trim() || isTyping()"
                class="absolute right-2 top-1.5 w-8 h-8 bg-indigo-600 disabled:opacity-30 rounded-lg flex items-center justify-center"
              >
                <i class="fas fa-paper-plane text-xs text-white"></i>
              </button>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class ChatBotComponent {
  private aiService = inject(AiService);

  isOpen = signal(false);
  isTyping = signal(false);
  userInput = signal('');
  messages = signal<{role: 'user' | 'assistant', content: string}[]>([
    { role: 'assistant', content: "Hi! I'm your AI production assistant. Need help with scene descriptions or script structure?" }
  ]);

  toggleChat() {
    this.isOpen.update(v => !v);
  }

  async sendMessage(event: Event) {
    event.preventDefault();
    const text = this.userInput().trim();
    if (!text || this.isTyping()) return;

    this.messages.update(m => [...m, { role: 'user', content: text }]);
    this.userInput.set('');
    this.isTyping.set(true);

    try {
      const response = await this.aiService.chatWithAssistant(text, this.messages());
      this.messages.update(m => [...m, { role: 'assistant', content: response }]);
      
      // Auto scroll
      setTimeout(() => {
        const container = document.getElementById('chat-container');
        if (container) container.scrollTop = container.scrollHeight;
      }, 50);
    } catch (err) {
      console.error(err);
      this.messages.update(m => [...m, { role: 'assistant', content: "Sorry, I'm having trouble connecting to the studio. Try again?" }]);
    } finally {
      this.isTyping.set(false);
    }
  }
}
