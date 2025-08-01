import React from 'react';
import { Button, Card, Space, Typography } from 'antd';
import { supabase } from './supabaseClient';

const { Title, Text } = Typography;

export default function Auth() {
  const handleGoogleSignIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
  };

  const handlePhoneSignIn = async () => {
    // For now, we'll use a simple phone number
    const phoneNumber = '+1234567890'; // You can change this
    const { error } = await supabase.auth.signInWithOtp({
      phone: phoneNumber
    });
    
    if (error) {
      console.error('Error sending OTP:', error);
      alert('Error sending OTP. Please try again.');
    } else {
      alert('OTP sent to your phone! Check your messages.');
    }
  };

  return (
    <div style={{ 
      maxWidth: 400, 
      margin: "100px auto", 
      padding: 24, 
      background: "#fff", 
      borderRadius: 8, 
      boxShadow: "0 2px 8px #f0f1f2" 
    }}>
      <Card>
        <Title level={2} style={{ textAlign: 'center', marginBottom: 24 }}>
          Task Manager
        </Title>
        <Text style={{ display: 'block', textAlign: 'center', marginBottom: 32, color: '#666' }}>
          Sign in to manage your tasks
        </Text>
        
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button 
            type="primary" 
            size="large" 
            block
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>
          
          <Button 
            size="large" 
            block
            onClick={handlePhoneSignIn}
          >
            Continue with Phone
          </Button>
        </Space>
        
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            For testing: Use Google sign-in to create an owner account
          </Text>
        </div>
      </Card>
    </div>
  );
} 