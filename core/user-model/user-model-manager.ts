import * as fs from 'fs';
import * as path from 'path';
import { IUserModelManager, IUserProfile, IUserObservation } from './user-profile';

export class UserModelManager implements IUserModelManager {
  private profileFilePath: string;
  private observationsFilePath: string;

  private defaultProfile(userId: string): IUserProfile {
    return {
      userId,
      name: 'Alberto',
      communicationPreference: {
        format: 'conversational_friendly',
        languagePreference: 'es-ES',
        estimatedReadingSpeedWordsPerMinute: 200
      },
      inferredHabits: {
        peakActivityHourStart: 9,
        peakActivityHourEnd: 18,
        preferredPlatforms: ['admin']
      },
      businessGoals: [
        {
          id: '1',
          description: 'Revisar objetivos semanales de Alpha Addiction',
          priority: 'high',
          status: 'in_progress'
        }
      ],
      detectedPatterns: []
    };
  }

  constructor() {
    const baseDir = path.resolve(process.cwd(), 'core/user-model');
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    this.profileFilePath = path.join(baseDir, 'user-profile.json');
    this.observationsFilePath = path.join(baseDir, 'user-observations.json');
  }

  /**
   * Obtiene el perfil dinámico actual del usuario.
   */
  async getProfile(userId: string): Promise<IUserProfile> {
    try {
      if (fs.existsSync(this.profileFilePath)) {
        const fileContent = fs.readFileSync(this.profileFilePath, 'utf-8');
        return JSON.parse(fileContent) as IUserProfile;
      }
    } catch (err) {
      console.error('❌ [UserModelManager] Failed to read user profile:', err);
    }
    const def = this.defaultProfile(userId);
    await this.saveProfile(def);
    return def;
  }

  /**
   * Guarda los cambios del perfil del usuario.
   */
  async saveProfile(profile: IUserProfile): Promise<void> {
    try {
      fs.writeFileSync(this.profileFilePath, JSON.stringify(profile, null, 2), 'utf-8');
    } catch (err) {
      console.error('❌ [UserModelManager] Failed to write user profile:', err);
    }
  }

  /**
   * Agrega una observación pasiva al log de comportamiento.
   */
  async addObservation(observation: IUserObservation): Promise<void> {
    try {
      let observations: IUserObservation[] = [];
      if (fs.existsSync(this.observationsFilePath)) {
        const fileContent = fs.readFileSync(this.observationsFilePath, 'utf-8');
        observations = JSON.parse(fileContent) as IUserObservation[];
      }
      observations.push(observation);
      fs.writeFileSync(this.observationsFilePath, JSON.stringify(observations, null, 2), 'utf-8');
    } catch (err) {
      console.error('❌ [UserModelManager] Failed to add observation:', err);
    }
  }

  /**
   * Refina el perfil consolidando observaciones mediante thresholds estadísticos.
   */
  async consolidateUserProfile(userId: string): Promise<IUserProfile> {
    const profile = await this.getProfile(userId);
    try {
      if (fs.existsSync(this.observationsFilePath)) {
        const fileContent = fs.readFileSync(this.observationsFilePath, 'utf-8');
        const observations = JSON.parse(fileContent) as IUserObservation[];
        
        const userObs = observations.filter(o => o.userId === userId && o.confidence > 0.7);
        
        const hours = userObs
          .filter(o => o.observedAction === 'active_session')
          .map(o => new Date(o.timestamp).getHours());
        
        if (hours.length > 5) {
          const minHour = Math.min(...hours);
          const maxHour = Math.max(...hours);
          profile.inferredHabits.peakActivityHourStart = minHour;
          profile.inferredHabits.peakActivityHourEnd = maxHour;
        }

        const patterns = userObs
          .filter(o => o.observedAction === 'behavior_pattern')
          .map(o => o.inferredValue);
        
        profile.detectedPatterns = Array.from(new Set([...profile.detectedPatterns, ...patterns]));
        
        await this.saveProfile(profile);
      }
    } catch (err) {
      console.error('❌ [UserModelManager] Failed to consolidate profile:', err);
    }
    return profile;
  }
}
