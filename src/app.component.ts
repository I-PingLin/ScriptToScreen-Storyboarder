
import { Component, signal, inject, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AiService, Scene } from './src/services/ai.service';
import { ChatBotComponent } from './src/components/chat-bot.component';

@Component({
  selector: 'app-root',
  imports: [FormsModule, ChatBotComponent],
  templateUrl: './app.component.html'
})
export class AppComponent {
  private aiService = inject(AiService);

  script = signal('');
  scenes = signal<Scene[]>([]);
  isAnalyzing = signal(false);
  isGeneratingAll = signal(false);
  selectedQuality = signal<'1K' | '2K' | '4K'>('2K');
  
  progress = computed(() => {
    const total = this.scenes().length;
    if (total === 0) return 0;
    const done = this.scenes().filter(s => s.imageUrl).length;
    return Math.round((done / total) * 100);
  });

  async onAnalyze() {
    if (!this.script().trim()) return;
    
    this.isAnalyzing.set(true);
    try {
      const result = await this.aiService.analyzeScript(this.script());
      this.scenes.set(result);
    } catch (err) {
      console.error(err);
      alert('Error analyzing script. Please try again.');
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  async generateScene(index: number) {
    const scene = this.scenes()[index];
    if (scene.isGenerating) return;

    this.scenes.update(prev => {
      const next = [...prev];
      next[index] = { ...next[index], isGenerating: true };
      return next;
    });

    try {
      const url = await this.aiService.generateImage(scene.visualPrompt, this.selectedQuality());
      this.scenes.update(prev => {
        const next = [...prev];
        next[index] = { ...next[index], imageUrl: url, isGenerating: false };
        return next;
      });
    } catch (err) {
      console.error(err);
      this.scenes.update(prev => {
        const next = [...prev];
        next[index] = { ...next[index], isGenerating: false };
        return next;
      });
    }
  }

  async generateAll() {
    this.isGeneratingAll.set(true);
    const scenes = this.scenes();
    for (let i = 0; i < scenes.length; i++) {
      if (!scenes[i].imageUrl) {
        await this.generateScene(i);
      }
    }
    this.isGeneratingAll.set(false);
  }

  clearAll() {
    if (confirm('Clear everything?')) {
      this.script.set('');
      this.scenes.set([]);
    }
  }

  downloadStoryboard() {
    const content = this.scenes().map(s => `Scene ${s.sceneNumber}: ${s.description}\nPrompt: ${s.visualPrompt}\nImage: ${s.imageUrl ? 'Generated' : 'Pending'}`).join('\n\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'storyboard-summary.txt';
    a.click();
  }
}
