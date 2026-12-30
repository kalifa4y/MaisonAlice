// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { generateOrderNumber, generateWhatsAppOrderUrl } from '../lib/whatsapp';
import { localDB } from '../lib/supabase';
import {
  registerAdminAccount,
  createPasswordResetOtp,
  verifyPasswordResetOtp,
  generateBackupRecoveryKey,
  verifyAdminPassword,
  hashAdminPassword
} from '../lib/adminAuth';
import { Order } from '../types';
import { THEMES, BAMAKO_DELIVERY_ZONES, INITIAL_PACKS } from '../lib/constants';

describe('Maison Alice — Business Logic, Admin Email Recovery & Verification Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('1. Order Number & WhatsApp Contract Tests', () => {
    it('generates compliant order numbers in format #MA-2026-XXXX', () => {
      const orderNum = generateOrderNumber();
      expect(orderNum).toMatch(/^#MA-\d{4}-\d{4}$/);
    });

    it('builds a correctly formatted WhatsApp URI with encoded characters and totals', () => {
      const mockOrder: Order = {
        id: 'ord-test-1',
        orderNumber: '#MA-2026-7890',
        customerName: 'Fatoumata Coulibaly',
        customerPhone: '76123456',
        packId: 'pack-normal',
        packName: 'Le Coffret Alice',
        packPrice: 15000,
        deliveryZoneId: 'zone-1',
        deliveryZoneName: 'ACI 2000 / Hamdallaye',
        deliveryAddress: 'Rue 312, Porte 45',
        deliveryFee: 0,
        totalAmount: 15000,
        paymentMethod: 'orange_money',
        status: 'pending_payment',
        createdAt: new Date().toISOString()
      };

      const url = generateWhatsAppOrderUrl(mockOrder, '+223 71 03 96 47');
      expect(url).toContain('wa.me/22371039647');
      expect(url).toContain(encodeURIComponent('Fatoumata Coulibaly'));
      expect(url).toContain(encodeURIComponent('#MA-2026-7890'));
    });
  });

  describe('2. Bamako Delivery Zones & Fee Accuracy', () => {
    it('contains all 8 required communes/districts across Rive Gauche and Rive Droite', () => {
      expect(BAMAKO_DELIVERY_ZONES.length).toBeGreaterThanOrEqual(8);
      const riveGaucheZones = BAMAKO_DELIVERY_ZONES.filter((z) => z.riverSide === 'rive_gauche');
      const riveDroiteZones = BAMAKO_DELIVERY_ZONES.filter((z) => z.riverSide === 'rive_droite');

      expect(riveGaucheZones.length).toBeGreaterThan(0);
      expect(riveDroiteZones.length).toBeGreaterThan(0);
    });

    it('ensures delivery is free in all 8 Bamako zones', () => {
      BAMAKO_DELIVERY_ZONES.forEach((z) => {
        expect(z.fee).toBe(0);
        expect(z.isActive).toBe(true);
      });
    });
  });

  describe('3. Dynamic Realms & Simple French Vocabulary', () => {
    it('defines the 3 Realms (Royaume Blanc, Chapelier Fou, Reine de Cœur) with distinct palettes', () => {
      expect(THEMES.cheshire_night).toBeDefined();
      expect(THEMES.cheshire_night.name).toBe('Chapelier Fou');
      expect(THEMES.cheshire_night.cardSuit).toBe('spade');
      expect(THEMES.cheshire_night.colors.primary).toBe('#18b8a6');

      expect(THEMES.mad_hatter_day).toBeDefined();
      expect(THEMES.mad_hatter_day.name).toBe('Royaume Blanc');
      expect(THEMES.mad_hatter_day.cardSuit).toBe('club');
      expect(THEMES.mad_hatter_day.colors.primary).toBe('#d93870');

      expect(THEMES.queen_of_hearts_evening).toBeDefined();
      expect(THEMES.queen_of_hearts_evening.name).toBe('Reine de Cœur');
      expect(THEMES.queen_of_hearts_evening.cardSuit).toBe('heart');
      expect(THEMES.queen_of_hearts_evening.colors.primary).toBe('#dc1e35');
    });

    it('uses simple, accessible French names and 5 items (3+2 layout) for all gift packs', () => {
      expect(INITIAL_PACKS.map((p) => p.name)).toEqual([
        "Le Coffret d'Alice",
        'Le Coffret du Chapelier',
        'Le Coffret de la Reine'
      ]);
      INITIAL_PACKS.forEach((p) => {
        expect(p.contents.length).toBe(5);
      });
      const serialized = JSON.stringify(INITIAL_PACKS);
      expect(serialized).not.toMatch(/Underland|Marmoreal|Salazen|Tulgey|Chronosphère/i);
    });
  });

  describe('4. Store Database & Order Lifecycle', () => {
    it('initializes with an empty order list without hardcoded mock orders', () => {
      const initialOrders = localDB.getOrders();
      expect(initialOrders).toEqual([]);
    });

    it('saves orders, retrieves them, and updates their status properly', () => {
      const newOrder: Order = {
        id: 'ord-test-lifecycle',
        orderNumber: '#MA-2026-9999',
        customerName: 'Oumar Diakité',
        customerPhone: '66778899',
        packId: 'pack-premium',
        packName: 'Le Coffret Royal du Chapelier',
        packPrice: 25000,
        deliveryZoneId: 'zone-4',
        deliveryZoneName: 'Bacodjicoroni',
        deliveryAddress: 'Face pharmacie',
        deliveryFee: 0,
        totalAmount: 25000,
        paymentMethod: 'wave',
        status: 'pending_payment',
        createdAt: new Date().toISOString()
      };

      localDB.saveOrder(newOrder);
      const ordersAfterSave = localDB.getOrders();
      expect(ordersAfterSave.some((o) => o.id === 'ord-test-lifecycle')).toBe(true);

      localDB.updateOrderStatus('ord-test-lifecycle', 'confirmed');
      const updatedOrder = localDB.getOrders().find((o) => o.id === 'ord-test-lifecycle');
      expect(updatedOrder?.status).toBe('confirmed');
    });

    it('saves packs with uploaded custom image Data URLs without losing custom visuals', () => {
      const customPack = {
        ...localDB.getPacks()[0],
        image: 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoBAAEAAkA4JaQAA3AA/vuUAAA='
      };

      localDB.savePacks([customPack]);
      const retrievedPacks = localDB.getPacks();
      expect(retrievedPacks[0].image).toBe(
        'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoBAAEAAkA4JaQAA3AA/vuUAAA='
      );
    });

    it('persists customized admin password hash and footer links in store settings', () => {
      const currentSettings = localDB.getSettings();
      const updatedSettings = {
        ...currentSettings,
        adminPasswordHash: 'pbkdf2$100000$00112233445566778899aabbccddeeff$aabbccdd',
        footerLinks: {
          instagram: 'https://instagram.com/custom_alice',
          tiktok: 'https://tiktok.com/@custom_alice',
          whatsapp: 'https://wa.me/22376000000',
          address: 'ACI 2000, Porte 40, Bamako',
          phone: '+223 76 00 00 00',
          legalText: 'Maison Alice SARL — Bamako Mali.'
        }
      };

      localDB.saveSettings(updatedSettings);
      const retrieved = localDB.getSettings();
      expect(retrieved.adminPasswordHash).toBe('pbkdf2$100000$00112233445566778899aabbccddeeff$aabbccdd');
      expect(retrieved.footerLinks?.instagram).toBe('https://instagram.com/custom_alice');
      expect(retrieved.footerLinks?.address).toBe('ACI 2000, Porte 40, Bamako');
    });
  });

  describe('5. Admin Email Registration & Password Recovery Flow', () => {
    it('registers an admin email, hashed password, and backup recovery key', async () => {
      const { settings, recoveryKey } = await registerAdminAccount(
        'Admin@MaisonAlice.com',
        'secretBamako2026'
      );

      expect(settings.adminEmail).toBe('admin@maisonalice.com');
      expect(settings.adminPasswordHash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
      expect(settings.adminPasswordHash).not.toContain('secretBamako2026');
      await expect(verifyAdminPassword('secretBamako2026', settings.adminPasswordHash)).resolves.toBe(true);
      await expect(verifyAdminPassword('wrong-password', settings.adminPasswordHash)).resolves.toBe(false);
      expect(settings.isAdminRegistered).toBe(true);
      expect(recoveryKey).toMatch(/^ALICE-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
      expect(localDB.getSettings().adminEmail).toBe('admin@maisonalice.com');
    });

    it('hashes the same password differently on each call (random salt)', async () => {
      const first = await hashAdminPassword('samePassword2026');
      const second = await hashAdminPassword('samePassword2026');
      expect(first).not.toBe(second);
      await expect(verifyAdminPassword('samePassword2026', first)).resolves.toBe(true);
      await expect(verifyAdminPassword('samePassword2026', second)).resolves.toBe(true);
      await expect(verifyAdminPassword('samePassword2026', undefined)).resolves.toBe(false);
      await expect(verifyAdminPassword('samePassword2026', 'not-a-hash')).resolves.toBe(false);
    });

    it('drops legacy plain-text admin passwords on read and forces re-registration', () => {
      const seeded = localDB.getSettings();
      localStorage.setItem(
        'maison_alice_settings_v2',
        JSON.stringify({
          ...seeded,
          adminEmail: 'old@maisonalice.com',
          adminPassword: 'legacy-secret',
          isAdminRegistered: true
        })
      );
      const retrieved = localDB.getSettings();
      expect('adminPassword' in retrieved).toBe(false);
      expect(retrieved.adminEmail).toBe('');
      expect(retrieved.isAdminRegistered).toBe(false);
    });

    it('creates and verifies a 6-digit password reset OTP for the registered email', () => {
      const email = 'admin@maisonalice.com';
      const otp = createPasswordResetOtp(email);
      expect(otp).toMatch(/^\d{6}$/);

      // Rejects wrong code
      const wrongAttempt = verifyPasswordResetOtp(email, '000000');
      if (otp !== '000000') {
        expect(wrongAttempt.valid).toBe(false);
      }

      // Accepts valid code
      const validAttempt = verifyPasswordResetOtp(email, otp);
      expect(validAttempt.valid).toBe(true);

      // Single-use OTP: cannot be reused after verification
      const replayAttempt = verifyPasswordResetOtp(email, otp);
      expect(replayAttempt.valid).toBe(false);
    });

    it('generates formatted backup recovery keys', () => {
      const key = generateBackupRecoveryKey();
      expect(key).toMatch(/^ALICE-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    });
  });
});
